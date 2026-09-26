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

// Upload/Save drawing to Google Drive
export async function uploadDrawingToGoogleDrive(
  drawingData: ExcalidrawFileData,
  customToken?: string
): Promise<{ id: string; name: string } | null> {
  const token = customToken || currentDriveToken;
  if (!token) return null;

  try {
    const fileName = (drawingData.title || 'Untitled Sketch') + '.excalidraw';
    const fileContent = JSON.stringify(drawingData, null, 2);

    const metadata = {
      name: fileName,
      mimeType: 'application/json',
      description: 'ExcelDraw Whiteboard Drawing',
    };

    const form = new FormData();
    form.append(
      'metadata',
      new Blob([JSON.stringify(metadata)], { type: 'application/json' })
    );
    form.append(
      'file',
      new Blob([fileContent], { type: 'application/json' })
    );

    const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    });

    if (res.ok) {
      return await res.json();
    } else {
      console.warn('Google Drive upload response error:', await res.text());
    }
  } catch (err) {
    console.warn('Google Drive upload error:', err);
  }

  return null;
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
