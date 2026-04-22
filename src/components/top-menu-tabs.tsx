"use client";

import { useState } from "react";

type TabKey = "fin-news" | "fii-dii";

const tabs: { key: TabKey; label: string }[] = [
  { key: "fin-news", label: "Fin News" },
  { key: "fii-dii", label: "FII/DII Data" },
];

export function TopMenuTabs() {
  const [activeTab, setActiveTab] = useState<TabKey>("fin-news");

  return (
    <div className="flex w-full shrink-0 justify-center">
      <nav className="inline-flex items-start justify-center align-middle gap-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 rounded-xl px-4 py-1 text-[14px] transition-colors ${
                isActive
                  ? "bg-[linear-gradient(0deg,rgba(255,214,231,0.78)_0%,rgba(0,0,0,0)_70%)] text-[#ffd6e7] shadow-md shadow-black/20"
                  : "bg-transparent text-white/55"
              }`}
              aria-pressed={isActive}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
