import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  deleteDoc 
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { 
  uploadDrawingToGoogleDrive, 
  listGoogleDriveDrawings, 
  loadDrawingFromGoogleDrive, 
  deleteDrawingFromGoogleDrive,
  isGoogleDriveConnected 
} from './googleDriveService';
import type { ExcalidrawFileData, DrawingMetadata } from '../types/drawing';

const LOCAL_STORAGE_KEY_PREFIX = 'exceldraw_drawing_';
const LOCAL_STORAGE_INDEX_KEY = 'exceldraw_index';

// Helper for local storage drawings index
function getLocalStorageIndex(): DrawingMetadata[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalStorageIndex(index: DrawingMetadata[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_INDEX_KEY, JSON.stringify(index));
  } catch (e) {
    console.error('Failed to update local storage index', e);
  }
}

export async function saveDrawingToCloud(
  drawing: ExcalidrawFileData, 
  userId?: string
): Promise<{ source: 'firebase' | 'googledrive' | 'local'; driveId?: string }> {
  const metadata: DrawingMetadata = {
    id: drawing.id,
    title: drawing.title || 'Untitled Sketch',
    createdAt: drawing.createdAt || Date.now(),
    updatedAt: Date.now(),
    userId: userId || 'guest',
    source: 'firebase',
  };

  // 1. Save directly to Firebase Firestore
  let savedToFirebase = false;
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'drawings', drawing.id);
      await setDoc(docRef, {
        id: drawing.id,
        title: metadata.title,
        elements: drawing.elements || [],
        createdAt: metadata.createdAt,
        updatedAt: metadata.updatedAt,
        userId: metadata.userId,
      });
      savedToFirebase = true;
    } catch (error) {
      console.warn('Firestore save notice:', error);
    }
  }

  // 2. Upload to Google Drive if connected
  let driveResult: { id: string; name: string } | null = null;
  if (isGoogleDriveConnected()) {
    try {
      driveResult = await uploadDrawingToGoogleDrive(drawing);
    } catch (e) {
      console.warn('Google Drive auto-upload notice:', e);
    }
  }

  // 3. Always maintain fast Local Storage backup
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + drawing.id, JSON.stringify(drawing));
    const index = getLocalStorageIndex();
    const existingIndex = index.findIndex((item) => item.id === drawing.id);
    if (existingIndex >= 0) {
      index[existingIndex] = metadata;
    } else {
      index.unshift(metadata);
    }
    saveLocalStorageIndex(index);
  } catch (e) {
    console.error('LocalStorage write error:', e);
  }

  if (driveResult) {
    return { source: 'googledrive', driveId: driveResult.id };
  }
  if (savedToFirebase) {
    return { source: 'firebase' };
  }
  return { source: 'local' };
}

export async function loadDrawingFromCloud(drawingId: string): Promise<ExcalidrawFileData | null> {
  // 1. Check Local Storage first for instantaneous switch
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + drawingId);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('LocalStorage read error:', e);
  }

  // 2. Fetch from Firebase Firestore
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'drawings', drawingId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as ExcalidrawFileData;
        // Cache to local storage
        localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + drawingId, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn('Firestore load notice:', e);
    }
  }

  // 3. Check Google Drive
  if (isGoogleDriveConnected()) {
    try {
      const driveData = await loadDrawingFromGoogleDrive(drawingId);
      if (driveData) return driveData;
    } catch (e) {
      console.warn('Google Drive read notice:', e);
    }
  }

  return null;
}

export async function getUserDrawingsFromCloud(userId?: string): Promise<DrawingMetadata[]> {
  const localDrawings = getLocalStorageIndex();
  const resultMap = new Map<string, DrawingMetadata>();

  // 1. Query Firebase Firestore
  if (isFirebaseConfigured && db) {
    try {
      let q;
      if (userId && userId !== 'guest') {
        q = query(
          collection(db, 'drawings'),
          where('userId', '==', userId)
        );
      } else {
        q = query(collection(db, 'drawings'));
      }
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        resultMap.set(data.id, {
          id: data.id,
          title: data.title || 'Untitled',
          createdAt: data.createdAt || Date.now(),
          updatedAt: data.updatedAt || Date.now(),
          userId: data.userId || 'guest',
          source: 'firebase',
        });
      });
    } catch (e) {
      console.warn('Firestore query notice:', e);
    }
  }

  // 2. Query Google Drive
  if (isGoogleDriveConnected()) {
    try {
      const driveDrawings = await listGoogleDriveDrawings();
      driveDrawings.forEach((item) => {
        if (!resultMap.has(item.id)) {
          resultMap.set(item.id, item);
        }
      });
    } catch (e) {
      console.warn('Google Drive query notice:', e);
    }
  }

  // 3. Merge Local Drawings
  localDrawings.forEach((item) => {
    if (!resultMap.has(item.id)) {
      resultMap.set(item.id, item);
    }
  });

  return Array.from(resultMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteDrawingFromCloud(drawingId: string, _userId?: string): Promise<boolean> {
  // 1. Delete from Firebase
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'drawings', drawingId));
    } catch (e) {
      console.warn('Firestore delete notice:', e);
    }
  }

  // 2. Delete from Google Drive
  if (isGoogleDriveConnected()) {
    try {
      await deleteDrawingFromGoogleDrive(drawingId);
    } catch (e) {
      console.warn('Google Drive delete notice:', e);
    }
  }

  // 3. Delete from Local Storage
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY_PREFIX + drawingId);
    const index = getLocalStorageIndex().filter((item) => item.id !== drawingId);
    saveLocalStorageIndex(index);
    return true;
  } catch (e) {
    console.error('LocalStorage delete error:', e);
    return false;
  }
}
