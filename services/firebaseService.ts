import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../firebase';

// Authentication Services
export const loginUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

// New Auth helper functions
import { sendEmailVerification, sendPasswordResetEmail, reload } from 'firebase/auth';

/**
 * Send verification email to currently signed‑in user.
 */
/**
 * Send verification email to currently signed‑in user.
 */
export const sendVerificationEmail = async (user?: any) => {
  const targetUser = user || auth.currentUser;
  if (!targetUser) {
    throw new Error('No authenticated user');
  }
  await sendEmailVerification(targetUser);
};

/**
 * Reload the auth user to get latest emailVerified flag.
 */
export const reloadCurrentUser = async () => {
  if (!auth.currentUser) {
    throw new Error('No authenticated user');
  }
  await reload(auth.currentUser);
  return auth.currentUser;
};

/**
 * Send password‑reset email.
 */
export const sendPasswordReset = async (email: string) => {
  await sendPasswordResetEmail(auth, email);
};

export const registerUser = async (email: string, password: string, userData: any) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // Store user data in Firestore
    await setDoc(doc(db, 'users', userCredential.user.uid), {
      ...userData,
      email,
      uid: userCredential.user.uid,
      createdAt: new Date(),
      role: userData.role
    });
    
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

export const updateUserProfile = async (uid: string, profileData: any) => {
  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(userDocRef, profileData, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw error;
  }
};


// Lost Items Services
export const createLostItem = async (itemData: any) => {
  try {
    const docId = Date.now().toString();
    const docRef = doc(db, 'lostItems', docId);
    await setDoc(docRef, {
      ...itemData,
      id: docId,
      createdAt: new Date(),
      status: 'pending'
    });
    return docId;
  } catch (error) {
    console.log("Error creating lost item:", error);
    throw error;
  }
};

export const getLostItems = async () => {
  try {
    const q = query(collection(db, 'lostItems'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    throw error;
  }
};

// Found Items Services
export const createFoundItem = async (itemData: any) => {
  try {
    const docRef = doc(collection(db, 'foundItems'));
    await setDoc(docRef, {
      ...itemData,
      id: docRef.id,
      createdAt: new Date(),
      status: 'available'
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const getFoundItems = async () => {
  try {
    const q = query(collection(db, 'foundItems'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    throw error;
  }
};

// Claims Services
export const createClaim = async (claimData: any) => {
  try {
    console.log("Creating claim with data:", claimData);
    console.log("Firestore db:", db);
    
    const docRef = doc(collection(db, 'claims'));
    console.log("Document reference created:", docRef.id);
    
    const docData = {
      ...claimData,
      id: docRef.id,
      createdAt: new Date(),
      status: 'under_review'
    };
    console.log("Document data to save:", docData);
    
    await setDoc(docRef, docData);
    console.log("Claim saved successfully");
    return docRef.id;
  } catch (error) {
    console.error("Error in createClaim:", error);
    console.error("Error code:", (error as any).code);
    console.error("Error message:", (error as any).message);
    throw error;
  }
};

export const getClaims = async () => {
  try {
    const q = query(collection(db, 'claims'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    throw error;
  }
};

export const approveClaim = async (claimId: string) => {
  try {
    const docRef = doc(db, 'claims', claimId);
    await setDoc(docRef, { 
      status: 'approved',
      reviewedAt: new Date()
    }, { merge: true });
    
    // Update lost item status to matched
    const claim = await getDoc(docRef);
    const claimData = claim.data();
    if (claimData?.lostItemId) {
      const lostItemRef = doc(db, 'lostItems', claimData.lostItemId);
      await setDoc(lostItemRef, { status: 'matched' }, { merge: true });
    }
    
    return claimId;
  } catch (error) {
    throw error;
  }
};

export const rejectClaim = async (claimId: string, reason: string) => {
  try {
    const docRef = doc(db, 'claims', claimId);
    await setDoc(docRef, { 
      status: 'rejected',
      rejectionReason: reason,
      reviewedAt: new Date()
    }, { merge: true });
    return claimId;
  } catch (error) {
    throw error;
  }
};

// Update claim to any admin-chosen status: approved | rejected | fake
export const updateClaimStatus = async (
  claimId: string,
  newStatus: 'approved' | 'rejected' | 'fake',
  reason?: string
) => {
  try {
    const docRef = doc(db, 'claims', claimId);
    const updateData: any = {
      status: newStatus,
      reviewedAt: new Date()
    };
    if (reason) updateData.rejectionReason = reason;

    await setDoc(docRef, updateData, { merge: true });

    // If approved, mark the linked lost item as matched
    if (newStatus === 'approved') {
      const claimSnap = await getDoc(docRef);
      const claimData = claimSnap.data();
      if (claimData?.lostItemId) {
        const lostItemRef = doc(db, 'lostItems', claimData.lostItemId);
        await setDoc(lostItemRef, { status: 'matched' }, { merge: true });
      }
    }
    return claimId;
  } catch (error) {
    throw error;
  }
};

// Toggle the isComplete flag on a claim
export const toggleClaimComplete = async (claimId: string, isComplete: boolean) => {
  try {
    const docRef = doc(db, 'claims', claimId);
    await setDoc(docRef, { isComplete, completedAt: isComplete ? new Date() : null }, { merge: true });
    return claimId;
  } catch (error) {
    throw error;
  }
};

// Cloudinary Image Upload Service
export const uploadImageToCloudinary = async (imageSource: string | File) => {
  try {
    console.log("=== Starting Cloudinary Image Upload ===");
    
    const CLOUDINARY_CLOUD_NAME = 'dq4hpfmxd';
    const CLOUDINARY_UPLOAD_PRESET = 'image_upload';
    const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
    
    let fileUri: string;
    let fileName: string;
    let mimeType: string;
    
    if (typeof imageSource === 'string') {
      // React Native environment - handle file URIs
      console.log("React Native environment detected, URI:", imageSource);
      fileUri = imageSource;
      fileName = 'image.jpg';
      mimeType = 'image/jpeg';
    } else {
      // Web environment - use File object directly
      console.log("Web environment detected, using File object");
      console.log("File size:", imageSource.size, "type:", imageSource.type);
      fileUri = (imageSource as any).uri || URL.createObjectURL(imageSource);
      fileName = imageSource.name || 'image.jpg';
      mimeType = imageSource.type || 'image/jpeg';
    }
    
    // Create FormData compatible with React Native
    const formData = new FormData();
    
    // In React Native, FormData.append expects (name, value, filename)
    // The third parameter (filename) is required for file uploads
    formData.append('file', {
      uri: fileUri,
      type: mimeType,
      name: fileName,
    } as any);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    
    console.log("Uploading to Cloudinary with URI:", fileUri);
    
    // Upload to Cloudinary
    // Note: Don't set Content-Type header manually - React Native will set it with correct boundary
    const response = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.log("Cloudinary upload failed:", errorText);
      throw new Error(`Cloudinary upload failed: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("Cloudinary response:", data);
    
    if (!data.secure_url) {
      throw new Error('No secure_url in Cloudinary response');
    }
    
    console.log("Image uploaded successfully, secure_url:", data.secure_url);
    return data.secure_url;
    
  } catch (error: any) {
    console.log("=== CLOUDINARY UPLOAD ERROR ===");
    console.log("Error type:", typeof error);
    console.log("Error message:", error.message);
    console.log("Error stack:", error.stack);
    console.log("Full error object:", error);
    
    throw new Error(`Image upload failed: ${error.message || 'Unknown error'}`);
  }
};

// User Profile Service
export const getUserProfile = async (uid: string) => {
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      // Return empty object so caller can handle missing profile gracefully
      return {};
    }
  } catch (error) {
    throw error;
  }
};

// Notifications Services
export const createNotification = async (notificationData: any) => {
  try {
    const docRef = doc(collection(db, 'notifications'));
    await setDoc(docRef, {
      ...notificationData,
      id: docRef.id,
      createdAt: new Date(),
      read: false
    });
    return docRef.id;
  } catch (error) {
    console.log("Error creating notification:", error);
    throw error;
  }
};

export const getNotifications = async () => {
  try {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.log("Error fetching notifications:", error);
    throw error;
  }
};

export const subscribeToNotifications = (userId: string, callback: (notifications: any[]) => void) => {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId)
    );
    return onSnapshot(q, (querySnapshot) => {
      const notifications = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort descending by createdAt in memory
      notifications.sort((a: any, b: any) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
      callback(notifications);
    });
  } catch (error) {
    console.log("Error subscribing to notifications:", error);
    throw error;
  }
};

export const markNotificationAsRead = async (notificationId: string) => {
  try {
    const docRef = doc(db, 'notifications', notificationId);
    await setDoc(docRef, { read: true }, { merge: true });
  } catch (error) {
    console.log("Error marking notification as read:", error);
    throw error;
  }
};

// --- CHAT SERVICES ---

export const createOrGetChatRoom = async (userId1: string, userId2: string, itemId: string) => {
  try {
    // Generate a consistent chatId regardless of who initiates
    const sortedIds = [userId1, userId2].sort();
    const chatId = `${sortedIds[0]}_${sortedIds[1]}_${itemId}`;
    
    const chatRef = doc(db, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);
    
    if (!chatSnap.exists()) {
      // Fetch user details for caching in the chat document
      const user1Snap = await getDoc(doc(db, 'users', userId1));
      const user2Snap = await getDoc(doc(db, 'users', userId2));
      
      const user1Name = user1Snap.exists() ? user1Snap.data().name : 'User';
      const user2Name = user2Snap.exists() ? user2Snap.data().name : 'User';

      await setDoc(chatRef, {
        id: chatId,
        participants: [userId1, userId2],
        participantDetails: {
          [userId1]: { name: user1Name },
          [userId2]: { name: user2Name }
        },
        itemId: itemId,
        lastMessage: "Chat started",
        lastMessageTime: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    }
    
    return chatId;
  } catch (error) {
    console.log("Error creating/getting chat room:", error);
    throw error;
  }
};

export const getUserChats = (userId: string, callback: (chats: any[]) => void) => {
  try {
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const chats = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      callback(chats);
    });
  } catch (error) {
    console.log("Error getting user chats:", error);
    throw error;
  }
};

export const sendMessage = async (chatId: string, senderId: string, text: string) => {
  try {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    await addDoc(messagesRef, {
      senderId,
      text,
      createdAt: serverTimestamp()
    });

    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      lastMessage: text,
      lastMessageTime: serverTimestamp()
    });
  } catch (error) {
    console.log("Error sending message:", error);
    throw error;
  }
};

export const subscribeToMessages = (chatId: string, callback: (messages: any[]) => void) => {
  try {
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    
    return onSnapshot(q, (querySnapshot) => {
      const messages = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      callback(messages);
    });
  } catch (error) {
    console.log("Error subscribing to messages:", error);
    throw error;
  }
};

