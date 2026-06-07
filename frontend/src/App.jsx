import React, { useState, useEffect, useRef } from "react";

// Precise UI-Coordinate Layout for Node Matrix Mapping
const NODE_MAP_DATA = {
  "A": { name: "Mall", x: 80, y: 180, fullLabel: "Mall (A)" },
  "B": { name: "Home", x: 220, y: 100, fullLabel: "Home (B)" },
  "C": { name: "College", x: 420, y: 100, fullLabel: "College (C)" },
  "D": { name: "Office", x: 340, y: 220, fullLabel: "Office (D)" },
  "E": { name: "Hospital", x: 540, y: 220, fullLabel: "Hospital (E)" },
  "F": { name: "Park", x: 680, y: 130, fullLabel: "Park (F)" },
  "G": { name: "Station", x: 180, y: 340, fullLabel: "Station (G)" },
  "H": { name: "Airport", x: 460, y: 350, fullLabel: "Airport (H)" },
  "I": { name: "Hub_I", x: 600, y: 350, fullLabel: "Hub_I (I)" },
  "J": { name: "Station_J", x: 740, y: 280, fullLabel: "Station (J)" }
};

// Default Static Edges Matrix to draw background road layers
const STATIC_EDGES = [
  { from: "A", to: "B", w: "1.2 km" }, { from: "A", to: "G", w: "2.0 km" },
  { from: "B", to: "C", w: "1.8 km" }, { from: "B", to: "D", w: "1.3 km" },
  { from: "C", to: "D", w: "1.2 km" }, { from: "C", to: "F", w: "2.1 km" },
  { from: "D", to: "E", w: "1.2 km" }, { from: "D", to: "H", w: "1.9 km" },
  { from: "E", to: "F", w: "1.7 km" }, { from: "E", to: "I", w: "2.3 km" },
  { from: "F", to: "J", w: "3.2 km" }, { from: "G", to: "H", w: "1.4 km" },
  { from: "H", to: "I", w: "1.3 km" }, { from: "I", to: "J", w: "1.3 km" }
];

export default function App() {
  // Navigation State Controllers
  const [sourceNode, setSourceNode] = useState("A");
  const [destNode, setDestNode] = useState("J");
  const [selectedAlgo, setSelectedAlgo] = useState("Dijkstra (Shortest Path)");
  const [routingObjective, setRoutingObjective] = useState("Shortest Distance");
  const [avoidTolls, setAvoidTolls] = useState(true);
  const [liveTraffic, setLiveTraffic] = useState(true);

  // Dynamic Telemetry State Metrics
  const [computedPath, setComputedPath] = useState(["A", "B", "D", "E", "I", "J"]);
  const [distance, setDistance] = useState("7.2 km");
  const [eta, setEta] = useState("20.3 min");
  const [tollCost, setTollCost] = useState("₹0");
  const [segments, setSegments] = useState("5");
  const [bfsLog, setBfsLog] = useState("A → B → G → D → C → H → E → I → F → J");
  const [dfsLog, setDfsLog] = useState("A → B → C → F → J → I → E → D → H → G");

  const canvasRef = useRef(null);

  // Trigger Dynamic Math Map Recalculation Repaint
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    
    // Smooth high DPI support clearing
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Baseline Ambient Connected Road System
    STATIC_EDGES.forEach(edge => {
      const p1 = NODE_MAP_DATA[edge.from];
      const p2 = NODE_MAP_DATA[edge.to];
      if (!p1 || !p2) return;

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = "rgba(30, 41, 59, 0.6)"; 
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]); // Clean dashed infrastructure styling
      ctx.stroke();
      ctx.setLineDash([]); // Reset line style

      // Print edge weight text ambient values
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      ctx.fillStyle = "#475569";
      ctx.font = "9px monospace";
      ctx.fillText(edge.w, midX - 10, midY - 4);
    });

    // 2. Overlay Active Runtime Traversal Routing Solution
    if (computedPath && computedPath.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < computedPath.length; i++) {
        const currNode = NODE_MAP_DATA[computedPath[i]];
        if (currNode) {
          if (i === 0) ctx.moveTo(currNode.x, currNode.y);
          else ctx.lineTo(currNode.x, currNode.y);
        }
      }
      ctx.strokeStyle = "#38bdf8"; // Vibrant Cyan line
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 12;
      ctx.shadowColor = "rgba(56, 189, 248, 0.4)";
      ctx.stroke();
      ctx.shadowBlur = 0; // Reset canvas glow modifier
    }

    // 3. Render Geolocation Virtual Node Anchor Clusters
    Object.entries(NODE_MAP_DATA).forEach(([key, node]) => {
      const isSource = key === sourceNode;
      const isDest = key === destNode;
      const isActivePart = computedPath.includes(key);

      ctx.beginPath();
      ctx.arc(node.x, node.y, 14, 0, 2 * Math.PI);
      
      // Compute accurate vector cluster status node backgrounds
      if (isSource) ctx.fillStyle = "#1e40af"; 
      else if (isDest) ctx.fillStyle = "#9f1239"; 
      else ctx.fillStyle = "#0f172a";

      ctx.fill();
      ctx.strokeStyle = isSource ? "#3b82f6" : isDest ? "#f43f5e" : isActivePart ? "#06b6d4" : "#1e293b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Node Character ID Center Markers
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(key, node.x, node.y);

      // Node Name Labels
      ctx.fillStyle = "#64748b";
      ctx.font = "10px sans-serif";
      ctx.fillText(node.name, node.x, node.y + 24);
    });
  }, [computedPath, sourceNode, destNode]);

  // Handle runtime action execution fetch pipelines
  const runRouteOptimizationEngine = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/v1/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: NODE_MAP_DATA[sourceNode].name,
          destination: NODE_MAP_DATA[destNode].name,
          algorithm: selectedAlgo,
          objective: routingObjective.toLowerCase().includes("time") ? "time" : routingObjective.toLowerCase().includes("eco") ? "eco" : "distance",
          avoid_tolls: avoidTolls,
          live_traffic: liveTraffic
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.path_nodes) setComputedPath(data.path_nodes);
        if (data.distance) setDistance(data.distance);
        if (data.eta) setEta(data.eta);
        if (data.tolls) setTollCost(data.tolls);
        if (data.segments) setSegments(data.segments);
        if (data.bfs_trace) setBfsLog(data.bfs_trace);
        if (data.dfs_trace) setDfsLog(data.dfs_trace);
      }
    } catch (err) {
      console.warn("Backend pipeline offline, running mockup sandbox data virtualization safely.");
    }
  };

  const resetLayout = () => {
    setSourceNode("A");
    setDestNode("J");
    setSelectedAlgo("Dijkstra (Shortest Path)");
    setRoutingObjective("Shortest Distance");
    setAvoidTolls(true);
    setLiveTraffic(true);
    setComputedPath(["A", "B", "D", "E", "I", "J"]);
    setDistance("7.2 km");
    setEta("20.3 min");
    setTollCost("₹0");
    setSegments("5");
    setBfsLog("A → B → G → D → C → H → E → I → F → J");
    setDfsLog("A → B → C → F → J → I → E → D → H → G");
  };

  return (
    <div className="w-screen h-screen bg-[#070a13] text-slate-200 flex flex-col font-sans overflow-hidden antialiased select-none">
      
      {/* TOP HEADER STATUS HUB */}
      <header className="h-14 border-b border-slate-900 bg-[#0b0f19] px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-bold text-sm">Ω</div>
          <div>
            <h1 className="text-sm font-bold text-slate-100 tracking-wide">Intelligent Route Planner</h1>
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Graph Algorithms Visualizer</p>
          </div>
        </div>

        {/* Global Dashboard Metrics Title Overlay */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-xs font-bold text-slate-200 block">{NODE_MAP_DATA[sourceNode].name} → {NODE_MAP_DATA[destNode].name}</span>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded inline-block font-medium mt-0.5">✓ Optimal Route Found</span>
          </div>
          <div className="text-slate-600 font-light text-xl">|</div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>🌙 21 May 2025, 10:45 PM</span>
            <div className="flex bg-slate-900 border border-slate-800 rounded p-0.5">
              <button className="px-2 py-0.5 rounded text-[10px]">Light</button>
              <button className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-100 text-[10px] font-bold shadow-sm">Dark</button>
            </div>
          </div>
        </div>
      </header>

      {/* WORKSPACE CONTENT CONTAINER */}
      <div className="flex flex-row flex-1 min-h-0 w-full p-4 gap-4 overflow-hidden">
        
        {/* LEFT COLUMN: CONTROL INTERFACE SYSTEM */}
        <aside className="w-72 bg-[#0b0f19] border border-slate-900 rounded-xl p-4 flex flex-col justify-between shrink-0 overflow-y-auto">
          <div className="space-y-5">
            <div>
              <span className="text-[10px] font-bold text-indigo-400 tracking-widest uppercase block mb-3">Route Configuration</span>
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[11px] text-slate-400 font-medium mb-1.5">Source</label>
                  <select value={sourceNode} onChange={e => setSourceNode(e.target.value)} className="w-full bg-[#111625] border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-indigo-500 transition-all">
                    {Object.entries(NODE_MAP_DATA).map(([k, v]) => <option key={k} value={k}>{v.fullLabel}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-medium mb-1.5">Destination</label>
                  <select value={destNode} onChange={e => setDestNode(e.target.value)} className="w-full bg-[#111625] border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-indigo-500 transition-all">
                    {Object.entries(NODE_MAP_DATA).map(([k, v]) => <option key={k} value={k}>{v.fullLabel}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1.5">Algorithm</label>
                <select value={selectedAlgo} onChange={e => setSelectedAlgo(e.target.value)} className="w-full bg-[#111625] border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-indigo-500 transition-all">
                  <option>Dijkstra (Shortest Path)</option>
                  <option>Bellman-Ford Engine</option>
                  <option>A* Search Matrix</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1.5">Objective</label>
                <select value={routingObjective} onChange={e => setRoutingObjective(e.target.value)} className="w-full bg-[#111625] border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-indigo-500 transition-all">
                  <option>Shortest Distance</option>
                  <option>Fastest Time Interval</option>
                  <option>Eco-Friendly Path</option>
                </select>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-indigo-400 tracking-widest uppercase block mb-2.5">Options</span>
              <div className="space-y-2 text-xs text-slate-300">
                <label className="flex items-center gap-2.5 cursor-pointer py-1">
                  <input type="checkbox" checked={avoidTolls} onChange={e => setAvoidTolls(e.target.checked)} className="rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-0 w-3.5 h-3.5" />
                  <span>Avoid Tolls</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer py-1">
                  <input type="checkbox" checked={liveTraffic} onChange={e => setLiveTraffic(e.target.checked)} className="rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-0 w-3.5 h-3.5" />
                  <span>Live Traffic Updates</span>
                </label>
              </div>
            </div>

            <div className="pt-2">
              <button onClick={runRouteOptimizationEngine} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold py-2.5 px-4 rounded-lg shadow-lg shadow-indigo-600/10 active:scale-[0.98] transition-all">
                Calculate Route
              </button>
              <button onClick={resetLayout} className="w-full bg-slate-900/40 border border-slate-800 hover:bg-slate-800 text-slate-400 text-xs font-medium py-2 rounded-lg mt-2 transition-all">
                Reset Layout
              </button>
            </div>
          </div>

          {/* INTERNAL GRAPH METADATA MONITOR TILES */}
          <div className="mt-6 border-t border-slate-900/80 pt-4">
            <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase block mb-2.5">Graph Info</span>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between"><span className="text-slate-500">Total Nodes</span><span className="text-slate-300 font-bold">10</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Total Edges</span><span className="text-slate-300 font-bold">15</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Connected</span><span className="text-emerald-400 font-medium">Yes</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Updated</span><span className="text-slate-400">Just now</span></div>
            </div>
          </div>
        </aside>

        {/* MIDDLE COLUMN: PRIMARY ROUTE VISUALIZATION INFRASTRUCTURE LAYERS */}
        <main className="flex-1 bg-[#0b0f19] border border-slate-900 rounded-xl p-4 flex flex-col justify-between overflow-hidden min-w-0">
          
          {/* TOP CORE HUD TELEMETRY BLOCKS ROW */}
          <div className="grid grid-cols-5 gap-3 shrink-0">
            {[
              { label: "Distance", metric: distance, desc: "Total distance", icon: "🛣️" },
              { label: "ETA", metric: eta, desc: "Estimated time", icon: "⏱️" },
              { label: "Cost / Toll", metric: tollCost, desc: "Total cost", icon: "🪙" },
              { label: "Segments", metric: segments, desc: "Road segments", icon: "🔗" },
              { label: "Algorithm", metric: selectedAlgo.split(" ")[0], desc: "Engine used", icon: "🌐" }
            ].map((item, index) => (
              <div key={index} className="bg-[#111625] border border-slate-900 p-3 rounded-xl relative overflow-hidden group">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block">{item.label}</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-lg font-black text-slate-100 font-mono tracking-tight">{item.metric}</span>
                </div>
                <span className="text-[9px] text-slate-600 block mt-0.5">{item.desc}</span>
                <span className="absolute right-2.5 bottom-2.5 opacity-10 text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
              </div>
            ))}
          </div>

          {/* DYNAMIC CANVAS VECTOR GRAPH INTERIOR BOX CONTAINER */}
          <div className="flex-1 bg-[#070a13] rounded-xl border border-slate-900/60 my-4 relative overflow-hidden flex items-center justify-center min-h-0">
            <div className="absolute top-3 left-4 bg-[#0b0f19]/80 border border-slate-800/60 px-2 py-1 rounded text-[10px] text-slate-400 uppercase font-mono tracking-widest z-10">Route Map</div>
            
            {/* VIRTUAL ZOOM HUD TOOLS OVERLAY PANEL */}
            <div className="absolute top-3 right-4 flex flex-col gap-1 z-10">
              <button className="w-6 h-6 bg-slate-900 border border-slate-800 rounded flex items-center justify-center font-bold text-slate-400 hover:text-slate-200 text-xs shadow-sm">+</button>
              <button className="w-6 h-6 bg-slate-900 border border-slate-800 rounded flex items-center justify-center font-bold text-slate-400 hover:text-slate-200 text-xs shadow-sm">-</button>
              <button className="w-6 h-6 bg-slate-900 border border-slate-800 rounded flex items-center justify-center font-bold text-slate-400 hover:text-slate-200 text-xs shadow-sm">⛶</button>
            </div>

            {/* RESPONSIVE VECTOR VIEWPORTS */}
            <canvas ref={canvasRef} width={820} height={420} className="max-w-full max-h-full block transform scale-95" />
          </div>

          {/* BOT ROW: LANDSCAPE ELEVATION METRIC MONITORS CHART */}
          <div className="h-28 bg-[#111625] border border-slate-900 rounded-xl p-3 shrink-0 flex flex-col justify-between">
            <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block">Elevation Profile</span>
            <div className="flex-1 w-full flex items-end gap-1 px-2 pt-2 relative">
              
              {/* Fake Generated Topographic Chart Fill */}
              {[42, 48, 55, 62, 58, 44, 49, 68, 74, 82, 64, 52, 45, 48, 58, 65, 72, 88, 94, 76, 54, 46, 42].map((val, idx) => (
                <div key={idx} className="flex-1 bg-gradient-to-t from-blue-600/30 to-sky-500/10 rounded-t-sm relative group" style={{ height: `${val}%` }}>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-950 px-1 py-0.5 rounded border border-slate-800 text-[8px] font-mono opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                    {Math.round(val * 1.4)}m
                  </div>
                </div>
              ))}

              {/* Absolute Grid Reference Helpers */}
              <div className="absolute left-0 bottom-1 font-mono text-[8px] text-slate-600">0 km</div>
              <div className="absolute right-0 bottom-1 font-mono text-[8px] text-slate-600">{distance}</div>
            </div>
          </div>
        </main>

        {/* RIGHT COLUMN: RECURSIVE STREAM RUNTIME ALGORITHMIC TRACE LOGGERS */}
        <aside className="w-72 bg-[#0b0f19] border border-slate-900 rounded-xl p-4 flex flex-col gap-4 shrink-0 overflow-y-auto">
          
          {/* TRAVERSAL ORDERS WRAPPER BOX */}
          <div className="space-y-3.5">
            <span className="text-[10px] font-bold text-indigo-400 tracking-widest uppercase block border-b border-slate-900 pb-2">Traversal Orders</span>
            
            {/* BFS QUEUE CONTAINER STREAM */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                <span className="text-[11px] font-bold text-slate-300">BFS (Breadth-First Search)</span>
              </div>
              <div className="bg-[#070a13] border border-slate-900 rounded-lg p-2.5 font-mono text-[10px] text-amber-300/90 leading-relaxed tracking-wide shadow-inner">
                {bfsLog}
              </div>
            </div>

            {/* DFS RECURSIVE STACK CONTAINER STREAM */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
                <span className="text-[11px] font-bold text-slate-300">DFS (Depth-First Search)</span>
              </div>
              <div className="bg-[#070a13] border border-slate-900 rounded-lg p-2.5 font-mono text-[10px] text-rose-400/90 leading-relaxed tracking-wide shadow-inner">
                {dfsLog}
              </div>
            </div>
          </div>

          {/* LOWER WRAPPER BOX: DIRECT STEP-BY-STEP SEGMENT ROUTE DETAILS */}
          <div className="flex-1 flex flex-col min-h-0">
            <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase block border-b border-slate-900 pb-2 mb-3">Route Details</span>
            <div className="flex-1 overflow-y-auto pr-1 space-y-4 relative font-sans text-xs">
              
              {/* Dynamic Step Line Interface Mapping Tracker */}
              <div className="absolute left-2 top-2 bottom-2 w-[1.5px] bg-slate-900" />

              {/* Dynamically Loop and Render All True Computed Nodes */}
              {computedPath.map((nodeKey, idx) => {
                const isStart = idx === 0;
                const isEnd = idx === computedPath.length - 1;
                const nodeInfo = NODE_MAP_DATA[nodeKey];

                return (
                  <div key={idx} className="flex gap-3 relative pl-6">
                    <div className={`absolute left-[5.5px] top-1 w-2.5 h-2.5 rounded-full border-2 border-[#0b0f19] z-10 ${isStart ? 'bg-blue-500' : isEnd ? 'bg-rose-500' : 'bg-slate-500'}`} />
                    <div>
                      <span className="font-bold text-slate-200 block">
                        {nodeInfo ? nodeInfo.fullLabel : `Point (${nodeKey})`}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {isStart ? "Origin Start Point" : isEnd ? "Destination Destination Hops Reached" : "Segment Intercept Point"}
                      </span>
                    </div>
                  </div>
                );
              })}

            </div>
          </div>

          {/* LOWER COMPACT LEGEND TRACKER PANEL */}
          <div className="border-t border-slate-900/80 pt-3 text-[10px] font-mono text-slate-500 space-y-1">
            <span className="uppercase tracking-wider font-bold block mb-1">Legend</span>
            <div className="flex items-center gap-2"><div className="w-2.5 h-0.5 bg-sky-400" /> <span>Optimal Path Line</span></div>
            <div className="flex items-center gap-2"><div className="w-2.5 h-0.5 border-t border-dashed border-amber-400" /> <span>BFS Traversal</span></div>
            <div className="flex items-center gap-2"><div className="w-2.5 h-0.5 border-t border-dashed border-rose-400" /> <span>DFS Traversal</span></div>
          </div>
        </aside>

      </div>
    </div>
  );
}