import { useState, useEffect } from "react";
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
  Download 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 850;

export default function Home() {
  const { toast } = useToast();
  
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
    }
  };

  const handleNewPage = () => {
    setPages([...pages, []]);
    setCurrentPageIndex(pages.length);
    toast({
      title: "Page Created",
      description: `You are now on page ${pages.length + 1}`,
    });
  };

  const handleClearPage = () => {
    if (confirm("Are you sure you want to clear this page?")) {
      handleStrokesChange([]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-6 relative">
      
      {/* Header / Brand */}
      <div className="absolute top-4 left-4 text-zinc-400 font-hand text-2xl rotate-[-2deg]">
        ZineMaker
      </div>

      {/* Toolbar */}
      <Card className="flex items-center gap-4 p-3 bg-zinc-800/90 border-zinc-700 backdrop-blur-sm text-zinc-100 shadow-2xl z-10 animate-in fade-in slide-in-from-top-4 duration-500">
        
        <div className="flex items-center gap-2 border-r border-zinc-700 pr-4">
          <Button 
            variant={tool === "pen" ? "default" : "ghost"}
            size="icon"
            onClick={() => setTool("pen")}
            className={tool === "pen" ? "bg-white text-black hover:bg-zinc-200" : "text-zinc-400 hover:text-white hover:bg-zinc-700"}
            data-testid="tool-pen"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-zinc-600 cursor-pointer hover:scale-110 transition-transform">
             <input 
               type="color" 
               value={color}
               onChange={(e) => {
                 setColor(e.target.value);
                 setTool("pen");
               }}
               className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 cursor-pointer border-none"
               data-testid="input-color"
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
            data-testid="input-size"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button 
            variant={tool === "eraser" ? "default" : "ghost"}
            size="icon"
            onClick={() => setTool("eraser")}
            className={tool === "eraser" ? "bg-white text-black hover:bg-zinc-200" : "text-zinc-400 hover:text-white hover:bg-zinc-700"}
            data-testid="tool-eraser"
          >
            <Eraser className="h-4 w-4" />
          </Button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleClearPage}
            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
            data-testid="action-clear"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

      </Card>

      {/* Main Canvas Area */}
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
        
        {/* Page Number Overlay (Subtle) */}
        <div className="absolute bottom-2 right-4 text-[10px] text-gray-300 font-mono pointer-events-none select-none">
           {currentPageIndex + 1}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between w-full max-w-[600px] text-zinc-100 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
        <div className="flex items-center gap-2">
           <Button 
             variant="outline" 
             onClick={handlePrevPage} 
             disabled={currentPageIndex === 0}
             className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white bg-zinc-900/50"
             data-testid="button-prev"
           >
             <ChevronLeft className="mr-2 h-4 w-4" /> Prev
           </Button>
        </div>

        <span className="font-mono text-sm text-zinc-500" data-testid="text-page-indicator">
          Page {currentPageIndex + 1} of {pages.length}
        </span>

        <div className="flex items-center gap-2">
          {currentPageIndex === pages.length - 1 ? (
            <Button 
              variant="default"
              onClick={handleNewPage}
              className="bg-zinc-100 text-zinc-900 hover:bg-white border-zinc-200 shadow-lg shadow-zinc-900/20"
              data-testid="button-new-page"
            >
              New Page <Plus className="ml-2 h-4 w-4" />
            </Button>
          ) : (
             <Button 
             variant="outline" 
             onClick={handleNextPage}
             className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white bg-zinc-900/50"
             data-testid="button-next"
           >
             Next <ChevronRight className="ml-2 h-4 w-4" />
           </Button>
          )}
        </div>
      </div>
    </div>
  );
}
