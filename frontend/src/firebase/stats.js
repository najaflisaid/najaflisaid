import { doc, getDoc, setDoc, increment } from "firebase/firestore";
import { db } from "./config";

const STATS_DOC = "stats";
const STATS_COLLECTION = "site_stats";

// Ziyarətçi sayını artır
export const incrementVisitor = async () => {
  try {
    const docRef = doc(db, STATS_COLLECTION, STATS_DOC);
    await setDoc(docRef, {
      total_visitors: increment(1),
      last_visit: new Date().toISOString()
    }, { merge: true });
    return { success: true };
  } catch (error) {
    console.error("Increment visitor error:", error);
    return { success: false };
  }
};

// Statistikanı al
export const getStats = async () => {
  try {
    const docRef = doc(db, STATS_COLLECTION, STATS_DOC);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { success: true, stats: docSnap.data() };
    } else {
      return { success: true, stats: { total_visitors: 0 } };
    }
  } catch (error) {
    console.error("Get stats error:", error);
    return { success: false, stats: { total_visitors: 0 } };
  }
};
