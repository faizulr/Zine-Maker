import React, { useRef, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

export type Point = { x: number; y: number };
export type Stroke = {
  points: Point[];
  color: string;
  width: number;
  tool: "pen" | "eraser";
};

interface ZineCanvasProps {
  strokes: Stroke[];
  onStrokesChange: (strokes: Stroke[]) => void;
  width: number;
  height: number;
  color: string;
  brushSize: number;
  tool: "pen" | "eraser";
}

export function ZineCanvas({
  strokes,
  onStrokesChange,
  width,
  height,
  color,
  brushSize,
  tool,
}: ZineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  // We keep a local reference to the current stroke being drawn to avoid React state lag in the draw loop
  const currentStrokeRef = useRef<Stroke | null>(null);

  // Initial draw and redraw when strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high DPI displays
    const dpr = window.devicePixelRatio || 1;
    // Only resize if dimensions don't match to avoid flicker, but here we enforce it
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    }

    // Clear and Redraw
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    strokes.forEach((stroke) => {
      if (stroke.points.length < 1) return;
      
      ctx.beginPath();
      ctx.lineWidth = stroke.width;
      ctx.strokeStyle = stroke.tool === "eraser" ? "#ffffff" : stroke.color;
      
      // If point is single, draw a dot
      if (stroke.points.length === 1) {
         ctx.fillStyle = ctx.strokeStyle;
         ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
         ctx.fill();
         return;
      }

      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        // Simple smoothing could go here, but lineTo is sufficient for "standard"
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
  }, [strokes, width, height]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
       if (e.touches.length === 0) return null;
       clientX = e.touches[0].clientX;
       clientY = e.touches[0].clientY;
    } else {
       clientX = (e as React.MouseEvent).clientX;
       clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    // Prevent scrolling on touch devices
    if ('touches' in e) e.preventDefault();
    
    const point = getCoordinates(e);
    if (!point) return;

    setIsDrawing(true);
    const newStroke: Stroke = {
      points: [point],
      color: color,
      width: brushSize,
      tool: tool,
    };
    currentStrokeRef.current = newStroke;
    
    // Optimistic update for visual feedback could happen here, 
    // but we'll rely on the useEffect for simplicity unless performance suffers.
    // Actually, for smoothness, we should draw the start immediately.
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
       ctx.beginPath();
       ctx.lineWidth = brushSize;
       ctx.strokeStyle = tool === "eraser" ? "#ffffff" : color;
       ctx.lineCap = "round";
       ctx.lineJoin = "round";
       ctx.fillStyle = ctx.strokeStyle;
       ctx.arc(point.x, point.y, brushSize / 2, 0, Math.PI * 2);
       ctx.fill();
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentStrokeRef.current) return;
    if ('touches' in e) e.preventDefault();

    const point = getCoordinates(e);
    if (!point) return;

    // Add point to ref
    currentStrokeRef.current.points.push(point);

    // Direct draw for performance (don't wait for React render)
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
      const points = currentStrokeRef.current.points;
      const lastPoint = points[points.length - 2];
      
      ctx.beginPath();
      ctx.lineWidth = currentStrokeRef.current.width;
      ctx.strokeStyle = currentStrokeRef.current.tool === "eraser" ? "#ffffff" : currentStrokeRef.current.color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing || !currentStrokeRef.current) return;

    setIsDrawing(false);
    // Commit the stroke to state
    onStrokesChange([...strokes, currentStrokeRef.current]);
    currentStrokeRef.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="bg-white shadow-xl touch-none cursor-crosshair"
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
      data-testid="drawing-canvas"
    />
  );
}
