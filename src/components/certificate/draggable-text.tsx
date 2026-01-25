"use client"

import React from "react";

interface DraggableTextProps {
  text?: string;
}

export default function DraggableText({ text = "Sample Text" }: DraggableTextProps) {
  // Minimal smoke implementation to support tests
  return <span data-testid="draggable-text">{text}</span>;
}
