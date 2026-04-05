import { useState, useEffect } from "react";
import { Clock, Pause, Save, Plus, X, Edit, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useAppContext } from "@/context/AppContext";

interface Note {
  id: number;
  timestamp?: string;
  text: string;
}

interface NotesPanelProps {
  notes?: Array<{ time: string; text: string }>;
}

const NotesPanel = ({ notes: aiNotes }: NotesPanelProps) => {
  const { learningData, url } = useAppContext();
  const learningId = (learningData as any)?._id;

  const [notes, setNotes] = useState<Note[]>([]);

  // 1. On component load, retrieve from localStorage or initialize with aiNotes
  useEffect(() => {
    console.log("[NotesPanel] Checking if URL exists:", !!url);
    if (!url) {
      console.log("[NotesPanel] No URL present. Clearing notes state.");
      setNotes([]);
      return;
    }

    const savedNotes = localStorage.getItem("notes");
    if (savedNotes) {
      try {
        const parsed = JSON.parse(savedNotes);
        setNotes(parsed);
        console.log("[NotesPanel] Loaded notes from localStorage for URL.");
      } catch (e) {
        console.error("Failed to parse local notes");
      }
    } else if (aiNotes) {
      setNotes(aiNotes.map((n, i) => ({ id: i + 1, timestamp: n.time, text: n.text })));
      console.log("[NotesPanel] Initialized notes with AI notes for URL.");
    }
  }, [aiNotes, url]);

  // 2. Sync to localStorage whenever notes change
  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);
  const [newNote, setNewNote] = useState("");
  const [pendingTimestamp, setPendingTimestamp] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editedText, setEditedText] = useState("");
  // Simple timer to simulate video progress
  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditedText(note.text);
  };
  
  const saveEdit = (id: number) => {
    setNotes(notes.map(n => n.id === id ? { ...n, text: editedText } : n));
    setEditingId(null);
    setEditedText("");
  };

  const deleteNote = (id: number) => {
    setNotes(notes.filter(n => n.id !== id));
  };
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    
    setNotes([...notes, { 
      id: Date.now(), 
      timestamp: pendingTimestamp || undefined, 
      text: newNote 
    }]);
    setNewNote("");
    setPendingTimestamp(null);
    toast.success("Note added!");
  };

  const handleAddTimestamp = () => {
    setPendingTimestamp(formatTime(timer));
    toast.info(`Timestamp ${formatTime(timer)} captured!`);
  };

  const saveNotes = async () => {
    localStorage.setItem("notes", JSON.stringify(notes));
    toast.success("Notes saved locally.");

    if (learningId) {
      try {
        const token = localStorage.getItem("token");
        const formattedNotes = notes.map(n => ({ time: n.timestamp || "0:00", text: n.text }));
        
        const res = await fetch(`${import.meta.env.VITE_API_URL}/learning/item/${learningId}/notes`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ notes: formattedNotes })
        });
        
        if (res.ok) {
          toast.success("Notes fully synced to cloud!");
        }
      } catch (e) {
        console.error("Failed to sync to database");
      }
    }
  };

  return (
    <div className="bg-card rounded-2xl shadow-card p-6 h-fit min-h-[400px] flex flex-col">
      <h2 className="font-bold text-lg mb-4">Your Notes</h2>

      {/* Note input */}
      <div className="space-y-3 mb-5">
        <div className="relative">
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Add a note..."
            rows={3}
            className="w-full px-4 py-3 rounded-lg bg-muted border border-transparent focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:bg-background focus:border-primary outline-none transition-colors text-sm resize-none"
          />
          {pendingTimestamp && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-primary/20 text-primary px-2 py-0.5 rounded-md text-[10px] font-bold">
              <Clock className="w-3 h-3" /> {pendingTimestamp}
              <button onClick={() => setPendingTimestamp(null)} className="hover:text-destructive">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={addNote}
            className="h-9 px-3.5 rounded-lg bg-primary/10 text-primary text-xs font-medium flex items-center gap-1.5 hover:bg-primary/15 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Note
          </button>
          
        </div>
      </div>

      {/* Notes list */}
      <div className="space-y-2 flex-1 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
        <AnimatePresence>

         {notes.map((note) => (
  <motion.div
    key={note.id}
    className="flex justify-between items-center bg-muted p-3 rounded-lg group"
  >
    <div className="flex items-center gap-3 w-full">
      <span className="text-primary text-sm font-mono shrink-0">{note.timestamp || ""}</span>

      {editingId === note.id ? (
        <div className="flex w-full gap-2 items-center">
          <input
            autoFocus
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveEdit(note.id)}
            className="flex-1 px-3 py-1.5 rounded-md border border-border bg-background text-sm outline-none"
          />
          <button onClick={() => saveEdit(note.id)} className="text-green-500 hover:text-green-600 transition-colors">
            <Check className="w-4 h-4" />
          </button>
          <button onClick={() => setEditingId(null)} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <span className="flex-1 text-sm">{note.text}</span>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
            <button onClick={() => startEdit(note)} className="text-muted-foreground hover:text-primary transition-colors">
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => deleteNote(note.id)} className="text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  </motion.div>
))}

        </AnimatePresence>
      </div>

      <div className="mt-6 pt-4 border-t border-border/50">
        <button
          onClick={saveNotes}
          className="h-10 px-5 rounded-xl gradient-primary text-primary-foreground text-sm font-medium flex items-center gap-2 transition-transform hover:scale-[1.03] active:scale-[0.97] w-full justify-center"
        >
          <Save className="w-4 h-4" /> Save All Notes
        </button>
      </div>
    </div>
  );
};

export default NotesPanel;
