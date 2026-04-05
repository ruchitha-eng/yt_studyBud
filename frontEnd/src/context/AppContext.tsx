import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "react-router-dom";

interface LearningData {
  summary?: string;
  practiceQuestions?: string[];
  quiz?: Array<{ question: string; options: string[]; answer: string }>;
  notes?: Array<{ time: string; text: string }>;
}

interface AppContextType {
  url: string;
  setUrl: (url: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  learningData: LearningData | undefined;
  setLearningData: (data: LearningData | undefined) => void;
  videoId: string | null;
  setVideoId: (id: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [url, setUrl] = useState(() => localStorage.getItem("app_url") || "");
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("app_tab") || "");
  const [videoId, setVideoId] = useState<string | null>(() => localStorage.getItem("app_videoId") || null);
  const [learningData, setLearningData] = useState<LearningData | undefined>(() => {
    const saved = localStorage.getItem("app_learningData");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return undefined;
      }
    }
    return undefined;
  });

  const location = useLocation();

  // Reset state if navigating to home with a new url state
  useEffect(() => {
    if (location.pathname === "/home" && location.state?.url && location.state.url !== url) {
      setUrl(location.state.url);
      setLearningData(undefined);
      setActiveTab("");
      setVideoId(null);
    }
  }, [location, url]);

  // Sync to localStorage
  useEffect(() => {
    if (url) localStorage.setItem("app_url", url);
    else localStorage.removeItem("app_url");

    if (activeTab) localStorage.setItem("app_tab", activeTab);
    else localStorage.removeItem("app_tab");

    if (videoId) localStorage.setItem("app_videoId", videoId);
    else localStorage.removeItem("app_videoId");

    if (learningData) localStorage.setItem("app_learningData", JSON.stringify(learningData));
    else localStorage.removeItem("app_learningData");
  }, [url, activeTab, videoId, learningData]);

  return (
    <AppContext.Provider
      value={{
        url,
        setUrl,
        activeTab,
        setActiveTab,
        learningData,
        setLearningData,
        videoId,
        setVideoId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};
