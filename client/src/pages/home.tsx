import { useState, useEffect, useMemo } from "react";
import { ZineCanvas, Stroke } from "@/components/zine-canvas";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Eraser, 
  Trash2, 
  Pencil, 
  Download,
  Sidebar,
  PanelLeft,
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 850;

// Optimized Preview Component
const PagePreview = ({ strokes }: { strokes: Stroke[] }) => {
  // Memoize the path generation so it only recalculates when strokes change
  const paths = useMemo(() => {
    return strokes.map((stroke, i) => {
      if (stroke.points.length < 2) {
         // Render dots for single points
         const p = stroke.points[0];
         if (!p) return null;
         return (
            <circle 
              key={i} 
              cx={p.x} 
              cy={p.y} 
              r={stroke.width / 2} 
              fill={stroke.tool === "eraser" ? "white" : stroke.color} 
            />
         );
      }

      const d = `M ${stroke.points[0].x} ${stroke.points[0].y} ` + 
                stroke.points.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ");
      
      return (
        <path
          key={i}
          d={d}
          stroke={stroke.tool === "eraser" ? "white" : stroke.color}
          strokeWidth={stroke.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }, [strokes]);

  return (
    <svg 
      viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`} 
      className="w-full h-full bg-white"
      preserveAspectRatio="xMidYMid meet"
    >
      {paths}
    </svg>
  );
};

export default function Home() {
  const { toast } = useToast();
  const [showSidebar, setShowSidebar] = useState(true);
  
  // State
  const [pages, setPages] = useState<Stroke[][]>(() => {
    const saved = localStorage.getItem("zine-pages");
    return saved ? JSON.parse(saved) : [[]];
  });
  
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [color, setColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(4);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");

  // Persistence
  useEffect(() => {
    localStorage.setItem("zine-pages", JSON.stringify(pages));
  }, [pages]);

  const currentStrokes = pages[currentPageIndex] || [];

  const handleStrokesChange = (newStrokes: Stroke[]) => {
    const newPages = [...pages];
    newPages[currentPageIndex] = newStrokes;
    setPages(newPages);
  };

  const handlePrevPage = () => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPageIndex < pages.length - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
    } else {
      // Optional: Auto-create next page if on last page? 
      // User request said "If the user clicks 'Next' on the last page, it should automatically create a new blank page."
      handleNewPage();
    }
  };

  const handleNewPage = () => {
    setPages([...pages, []]);
    setCurrentPageIndex(pages.length); // Jump to new page (index is length before update, but state update is async so we use current length which will be the index of new item)
    // Actually, pages.length is the index of the *next* item.
    toast({
      title: "Page Created",
      description: `Page ${pages.length + 1} added to your zine.`,
    });
  };
  
  const handleDeletePage = (index: number, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent selecting the page
    if (pages.length <= 1) {
      toast({ title: "Cannot delete last page", variant: "destructive" });
      return;
    }
    
    if (confirm(`Delete page ${index + 1}?`)) {
       const newPages = pages.filter((_, i) => i !== index);
       setPages(newPages);
       // Adjust index if we deleted the current page or a page before it
       if (index === currentPageIndex) {
          setCurrentPageIndex(Math.max(0, index - 1));
       } else if (index < currentPageIndex) {
          setCurrentPageIndex(currentPageIndex - 1);
       }
    }
  };

  const handleClearPage = () => {
    if (confirm("Are you sure you want to clear this page?")) {
      handleStrokesChange([]);
    }
  };

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#333]">
      
      {/* Sidebar - Page List */}
      <div 
        className={cn(
          "bg-zinc-900 border-r border-zinc-800 flex flex-col transition-all duration-300 ease-in-out relative z-20",
          showSidebar ? "w-64" : "w-0 opacity-0 overflow-hidden"
        )}
      >
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="font-hand text-xl text-zinc-400 rotate-[-2deg]">Pages</h2>
          <span className="text-xs text-zinc-600 font-mono">{pages.length} total</span>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="flex flex-col gap-4">
            {pages.map((pageStrokes, index) => (
              <div 
                key={index}
                onClick={() => setCurrentPageIndex(index)}
                className={cn(
                  "group relative aspect-[600/850] w-full rounded-md border-2 overflow-hidden cursor-pointer transition-all hover:scale-[1.02]",
                  currentPageIndex === index 
                    ? "border-primary shadow-[0_0_15px_rgba(255,255,255,0.1)] ring-1 ring-primary/50" 
                    : "border-zinc-700 opacity-60 hover:opacity-100 hover:border-zinc-500"
                )}
                data-testid={`thumbnail-page-${index}`}
              >
                {/* Mini Preview */}
                <div className="absolute inset-0 bg-white">
                   <PagePreview strokes={pageStrokes} />
                </div>
                
                {/* Overlay Number */}
                <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm font-mono">
                  {index + 1}
                </div>
                
                {/* Delete Button (visible on hover) */}
                <button
                  onClick={(e) => handleDeletePage(index, e)}
                  className="absolute top-2 right-2 p-1.5 bg-red-500/80 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  title="Delete Page"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            
            {/* Add Page Button in Sidebar */}
            <Button 
              variant="outline" 
              className="w-full border-dashed border-zinc-700 text-zinc-500 hover:text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800 h-24 flex flex-col gap-2"
              onClick={handleNewPage}
              data-testid="sidebar-add-page"
            >
              <Plus className="w-6 h-6" />
              <span>Add Page</span>
            </Button>
          </div>
        </ScrollArea>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full relative">
        
        {/* Toggle Sidebar Button */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setShowSidebar(!showSidebar)}
          className="absolute top-4 left-4 z-20 text-zinc-500 hover:text-white"
        >
          <PanelLeft className="w-5 h-5" />
        </Button>

        {/* Floating Toolbar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
          <Card className="flex items-center gap-4 p-3 bg-zinc-800/90 border-zinc-700 backdrop-blur-sm text-zinc-100 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-2 border-r border-zinc-700 pr-4">
              <Button 
                variant={tool === "pen" ? "default" : "ghost"}
                size="icon"
                onClick={() => setTool("pen")}
                className={tool === "pen" ? "bg-white text-black hover:bg-zinc-200" : "text-zinc-400 hover:text-white hover:bg-zinc-700"}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-zinc-600 cursor-pointer hover:scale-110 transition-transform">
                <input 
                  type="color" 
                  value={color}
                  onChange={(e) => { setColor(e.target.value); setTool("pen"); }}
                  className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 cursor-pointer border-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-3 w-32 border-r border-zinc-700 pr-4">
              <div className="h-2 w-2 rounded-full bg-current" style={{ width: brushSize, height: brushSize, minWidth: 2, minHeight: 2 }} />
              <Slider 
                value={[brushSize]} 
                onValueChange={(v) => setBrushSize(v[0])} 
                min={1} 
                max={50} 
                step={1}
                className="cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant={tool === "eraser" ? "default" : "ghost"}
                size="icon"
                onClick={() => setTool("eraser")}
                className={tool === "eraser" ? "bg-white text-black hover:bg-zinc-200" : "text-zinc-400 hover:text-white hover:bg-zinc-700"}
              >
                <Eraser className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleClearPage}
                className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>

        {/* Canvas Container */}
        <div className="flex-1 flex items-center justify-center p-8 bg-[#333] overflow-auto">
          <div className="relative shadow-2xl transition-all duration-300">
            <ZineCanvas
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              strokes={currentStrokes}
              onStrokesChange={handleStrokesChange}
              color={color}
              brushSize={brushSize}
              tool={tool}
            />
            {/* Page Number Overlay on Canvas */}
            <div className="absolute bottom-2 right-4 text-[10px] text-gray-300 font-mono pointer-events-none select-none">
              {currentPageIndex + 1} / {pages.length}
            </div>
          </div>
        </div>

        {/* Bottom Navigation (Optional but helpful for quick flips) */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-zinc-900/80 p-2 rounded-full backdrop-blur-sm border border-zinc-800 text-white z-10 opacity-50 hover:opacity-100 transition-opacity">
           <Button 
             variant="ghost" 
             size="icon" 
             onClick={handlePrevPage} 
             disabled={currentPageIndex === 0}
             className="rounded-full hover:bg-white/10"
           >
             <ChevronLeft className="h-4 w-4" />
           </Button>
           <span className="text-xs font-mono w-20 text-center select-none">
             Page {currentPageIndex + 1}
           </span>
           <Button 
             variant="ghost" 
             size="icon" 
             onClick={handleNextPage}
             // disabled={currentPageIndex === pages.length - 1} // Can always go next to create new page
             className="rounded-full hover:bg-white/10"
           >
             {currentPageIndex === pages.length - 1 ? <Plus className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
           </Button>
        </div>
      </div>
    </div>
  );
}
