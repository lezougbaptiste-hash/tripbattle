// ✨ Stylish, fun, mobile-first version (Tinder-like UI)
// Requires: Tailwind + Firebase

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  doc,
  updateDoc,
  increment,
  setDoc,
  getDoc
} from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "YOUR_KEY",
  authDomain: "YOUR_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export default function App() {
  const [name, setName] = useState("");
  const [user, setUser] = useState(null);
  const [uid, setUid] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [form, setForm] = useState({ destination: "", flight: "", housing: "", link: "" });
  const [duel, setDuel] = useState(null);

  useEffect(() => {
    signInAnonymously(auth).then((res) => setUid(res.user.uid));

    const unsub = onSnapshot(collection(db, "proposals"), (snapshot) => {
      setProposals(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const submitProposal = async () => {
    if (!form.destination) return;
    await addDoc(collection(db, "proposals"), {
      ...form,
      authorName: user,
      authorId: uid,
      votes: 0,
    });
    setForm({ destination: "", flight: "", housing: "", link: "" });
  };

  const generateDuel = () => {
    if (proposals.length < 2) return;
    const shuffled = [...proposals].sort(() => 0.5 - Math.random());
    setDuel([shuffled[0], shuffled[1]]);
  };

  const vote = async (proposal) => {
    const voteRef = doc(db, "votes", `${uid}_${proposal.id}`);
    const existingVote = await getDoc(voteRef);
    if (existingVote.exists()) return;

    await setDoc(voteRef, { userId: uid, proposalId: proposal.id });
    await updateDoc(doc(db, "proposals", proposal.id), {
      votes: increment(1),
    });

    generateDuel();
  };

  // 🟣 LOGIN SCREEN
  if (!user) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-500">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-80 text-center">
          <h1 className="text-2xl font-bold mb-4">🌍 Trip Battle</h1>
          <input
            className="border p-2 w-full rounded mb-4"
            placeholder="Ton prénom"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            className="bg-purple-600 text-white w-full p-2 rounded-xl"
            onClick={() => setUser(name)}
          >
            Entrer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <h1 className="text-2xl font-bold text-center mb-4">✈️ Trip Battle</h1>

      {/* FORM */}
      <div className="bg-white p-4 rounded-2xl shadow mb-6">
        <input className="input" placeholder="Destination" value={form.destination}
          onChange={(e) => setForm({ ...form, destination: e.target.value })} />
        <input className="input" placeholder="Prix avion" value={form.flight}
          onChange={(e) => setForm({ ...form, flight: e.target.value })} />
        <input className="input" placeholder="Prix logement" value={form.housing}
          onChange={(e) => setForm({ ...form, housing: e.target.value })} />
        <input className="input" placeholder="Lien logement" value={form.link}
          onChange={(e) => setForm({ ...form, link: e.target.value })} />

        <button onClick={submitProposal} className="btn-primary mt-2">
          Ajouter
        </button>
      </div>

      {/* DUEL */}
      <div className="text-center mb-4">
        <button onClick={generateDuel} className="btn-secondary">
          🎲 Lancer un duel
        </button>
      </div>

      <AnimatePresence>
        {duel && (
          <div className="grid grid-cols-1 gap-4">
            {duel.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => vote(p)}
                className="bg-white p-6 rounded-2xl shadow-xl cursor-pointer"
              >
                <h2 className="text-xl font-bold">{p.destination}</h2>
                <p>✈️ {p.flight}</p>
                <p>🏠 {p.housing}</p>
                <a href={p.link} target="_blank" className="text-blue-500">Voir logement</a>
                <p className="mt-2 text-sm text-gray-500">❤️ {p.votes}</p>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* RANKING */}
      <div className="mt-6">
        <h2 className="text-lg font-bold mb-2">🏆 Classement</h2>
        {proposals
          .sort((a, b) => b.votes - a.votes)
          .map((p) => (
            <div key={p.id} className="bg-white p-3 rounded-xl shadow mb-2">
              {p.destination} — {p.votes} votes
            </div>
          ))}
      </div>

      {/* STYLES */}
      <style>{`
        .input {
          width: 100%;
          padding: 8px;
          margin-bottom: 8px;
          border-radius: 10px;
          border: 1px solid #ddd;
        }
        .btn-primary {
          width: 100%;
          background: #7c3aed;
          color: white;
          padding: 10px;
          border-radius: 12px;
        }
        .btn-secondary {
          background: #ec4899;
          color: white;
          padding: 10px 20px;
          border-radius: 12px;
        }
      `}</style>
    </div>
  );
}

/* 🔐 Firestore rules identical to previous version */
