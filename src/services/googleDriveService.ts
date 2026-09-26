import type { ExcalidrawFileData, DrawingMetadata } from '../types/drawing';

let currentDriveToken: string | null = null;

// Allow token to be persisted across page reloads in sessionStorage
const TOKEN_STORAGE_KEY = 'exceldraw_google_drive_token';

try {
  currentDriveToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
} catch {
  // Ignore
}

export function setGoogleDriveToken(token: string | null) {
  currentDriveToken = token;
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function getGoogleDriveToken(): string | null {
  return currentDriveToken;
}

export function isGoogleDriveConnected(): boolean {
  return Boolean(currentDriveToken);
}

export function isGoogleDriveConfigured(): boolean {
  return true; // Configured via Firebase Google Auth Provider with drive.file scope
}

// Upload/Save drawing to Google Drive using Google REST API v3 multipart/related specification
export async function uploadDrawingToGoogleDrive(
  drawingData: ExcalidrawFileData,
  customToken?: string
): Promise<{ id: string; name: string } | null> {
  const token = customToken || currentDriveToken;
  if (!token) {
    throw new Error('Google Drive is not connected. Please click Connect above.');
  }

  const fileName = (drawingData.title || 'Untitled Sketch') + '.excalidraw';
  const fileContent = JSON.stringify(drawingData, null, 2);

  const boundary = '-------314159265358979323846';
  const delimiter = "\r\n--" + boundary + "\r\n";
  const close_delim = "\r\n--" + boundary + "--";

  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    description: 'ExcelDraw Whiteboard Drawing',
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    close_delim;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (res.status === 401) {
    setGoogleDriveToken(null);
    throw new Error('Google Drive session expired. Please click "Sign In with Google" to refresh authorization.');
  }

  if (!res.ok) {
    if (res.status === 403) {
      console.warn('Google Drive notice: Google Drive API has not been enabled in Google Cloud Console yet. Drawings are safely stored locally and in Firebase.');
      return null;
    }
    if (res.status === 401) {
      setGoogleDriveToken(null);
      return null;
    }
    let errMsg = `Google Drive error (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.error?.message) {
        errMsg = errData.error.message;
      }
    } catch {
      // Ignore parse failure
    }
    throw new Error(errMsg);
  }

  return await res.json();
}

export const saveDrawingToGoogleDrive = uploadDrawingToGoogleDrive;

// List drawings saved in Google Drive
export async function listGoogleDriveDrawings(): Promise<DrawingMetadata[]> {
  if (!currentDriveToken) return [];

  try {
    const queryParam = encodeURIComponent(
      "mimeType = 'application/json' and (name contains '.excalidraw' or name contains 'exceldraw') and trashed = false"
    );
    const url = `https://www.googleapis.com/drive/v3/files?q=${queryParam}&fields=files(id,name,mimeType,modifiedTime,webViewLink)&orderBy=modifiedTime%20desc`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${currentDriveToken}` },
    });

    if (res.status === 401) {
      setGoogleDriveToken(null);
      return [];
    }
    if (res.status === 403) {
      return [];
    }

    if (res.ok) {
      const data = await res.json();
      return (data.files || []).map((file: any) => ({
        id: file.id,
        title: file.name.replace(/\.excalidraw$/i, ''),
        createdAt: file.modifiedTime ? new Date(file.modifiedTime).getTime() : Date.now(),
        updatedAt: file.modifiedTime ? new Date(file.modifiedTime).getTime() : Date.now(),
        source: 'googledrive',
      }));
    }
  } catch (err) {
    console.warn('Listing Google Drive files error:', err);
  }

  return [];
}

// Load drawing by Google Drive file ID
export async function loadDrawingFromGoogleDrive(fileId: string): Promise<ExcalidrawFileData | null> {
  if (!currentDriveToken) return null;

  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${currentDriveToken}` },
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Download from Google Drive error:', err);
  }

  return null;
}

// Delete drawing from Google Drive
export async function deleteDrawingFromGoogleDrive(fileId: string): Promise<boolean> {
  if (!currentDriveToken) return false;

  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${currentDriveToken}` },
    });
    return res.ok;
  } catch (err) {
    console.warn('Google Drive delete error:', err);
    return false;
  }
}
