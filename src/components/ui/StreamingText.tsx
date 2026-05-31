"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface StreamingTextProps {
  text: string;
  speed?: number;
  className?: string;
  onComplete?: () => void;
}

export function StreamingText({
  text,
  speed = 8,
  className,
  onComplete,
}: StreamingTextProps) {
  const [displayText, setDisplayText] = useState("");
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    if (!text) {
      setDisplayText("");
      setIsComplete(false);
      return;
    }

    let idx = 0;
    setDisplayText("");
    setIsComplete(false);

    const interval = setInterval(() => {
      if (idx < text.length) {
        setDisplayText(text.slice(0, idx + 1));
        idx++;
      } else {
        clearInterval(interval);
        setIsComplete(true);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, onComplete]);

  return (
    <span className={cn("whitespace-pre-wrap", className)}>
      {displayText}
      {!isComplete && displayText.length < text.length && (
        <span
          className="inline-block w-[2px] h-[1em] bg-indigo-400 ml-0.5 align-text-bottom"
          style={{ animation: "typing-cursor 0.8s ease-in-out infinite" }}
        />
      )}
    </span>
  );
}
