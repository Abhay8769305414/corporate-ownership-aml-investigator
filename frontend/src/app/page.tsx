"use client";

import React, { useState, useEffect } from "react";
import { api, GraphData, GraphNode, GraphLink, Stats } from "../lib/api";
import SearchPanel from "../components/SearchPanel";
import ScenarioCards from "../components/ScenarioCards";
import dynamic from "next/dynamic";
const GraphVisualizer = dynamic(() => import("../components/GraphVisualizer"), { ssr: false });
import EntityDetails from "../components/EntityDetails";
import {
  ShieldCheck,
  ShieldAlert,
  Database,
  Building2,
  Users,
  MapPin,
  AlertTriangle,
  RefreshCw,
  Info,
} from "lucide-react";

export default function Home() {
  // DB status
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [dbMessage, setDbMessage] = useState<string>(
    "Checking database connection...",
  );

  // Dashboard Stats
  const [stats, setStats] = useState<Stats | null>(null);

  // Graph Canvas State
  const [graphData, setGraphData] = useState<GraphData>({
    nodes: [],
    links: [],
  });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [activeScenario, setActiveScenario] = useState<string | null>(null);
  const [currentQueryTitle, setCurrentQueryTitle] = useState<string>(
    "Tax Haven Hotspots (Initial)",
  );

  // Highlight/Filter lists
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(
    new Set(),
  );
  const [highlightedLinkIds, setHighlightedLinkIds] = useState<Set<string>>(
    new Set(),
  );

  // Loading and Error States
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Check connection and seed initial stats/graph on mount
  useEffect(() => {
    async function initDashboard() {
      setIsLoading(true);
      try {
        const health = await api.checkHealth();
        setDbConnected(health.connected);
        setDbMessage(health.message);

        if (health.connected) {
          // Load database metrics
          const dbStats = await api.getStats();
          setStats(dbStats);

          // Load a default visual network (Tax Havens) so the page isn't blank
          const initialData = await api.getTaxHavens();
          setGraphData(initialData);
          setCurrentQueryTitle("Tax Haven Hotspots (Offshore Network)");
        }
      } catch (err: any) {
        console.error(err);
        setDbConnected(false);
        setDbMessage(err.message || "Unable to reach backend API");
        setApiError(
          "FastAPI backend server is unreachable. Ensure it is running on port 8000.",
        );
      } finally {
        setIsLoading(false);
      }
    }
    initDashboard();
  }, []);

  // Handler when selecting a scenario
  const handleSelectScenario = async (scenarioId: string) => {
    setIsLoading(true);
    setApiError(null);
    setActiveScenario(scenarioId);
    setSelectedNode(null); // Close drawer

    try {
      let data: GraphData = { nodes: [], links: [] };
      if (scenarioId === "ubo") {
        // Nova Retail UBO is P001 -> C005 -> C006 -> C004
        data = await api.getUBOChain("C004");
        setCurrentQueryTitle(
          "Ultimate Beneficial Owner (UBO) Chain: Nova Retail Corp",
        );
      } else if (scenarioId === "circular") {
        // Apex circular loop
        data = await api.getCircularLoops("C001");
        setCurrentQueryTitle("Circular Ownership Loop: Apex Holdings Ltd");
      } else if (scenarioId === "nominee") {
        // Nominee director networks
        data = await api.getSharedDirectors();
        setCurrentQueryTitle("Nominee Director Network: Juan Ortega");
      } else if (scenarioId === "tax_havens") {
        // Tax Haven Hotspots
        data = await api.getTaxHavens();
        setCurrentQueryTitle("Offshore Tax Haven Concentrations");
      }

      setGraphData(data);

      // Auto-highlight all nodes in path
      const nodeIds = new Set(data.nodes.map((n) => n.id));
      const linkIds = new Set(data.links.map((l) => `${l.source}-${l.target}`));
      setHighlightedNodeIds(nodeIds);
      setHighlightedLinkIds(linkIds);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || "Failed to load scenario data.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handler for search selection (focuses node and loads neighborhood)
  const handleSelectEntity = async (entityId: string) => {
    setIsLoading(true);
    setApiError(null);
    setActiveScenario(null);

    try {
      const data = await api.getEntityNeighborhood(entityId);
      setGraphData(data);
      setCurrentQueryTitle(`1-Hop Entity Neighborhood: ${entityId}`);

      // Highlight target node
      setHighlightedNodeIds(new Set(data.nodes.map((n) => n.id)));
      setHighlightedLinkIds(
        new Set(data.links.map((l) => `${l.source}-${l.target}`)),
      );

      // Open details drawer for focus entity
      const focusNode = data.nodes.find((n) => n.id === entityId);
      if (focusNode) {
        setSelectedNode(focusNode);
      }
    } catch (err: any) {
      console.error(err);
      setApiError(
        err.message || `Failed to fetch entity details for ${entityId}`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Handler for custom shortest path calculation
  const handleFindShortestPath = async (start: string, end: string) => {
    setIsLoading(true);
    setApiError(null);
    setActiveScenario(null);
    setSelectedNode(null);

    try {
      const data = await api.getShortestPath(start, end);
      setGraphData(data);
      setCurrentQueryTitle(`Shortest Path Network: ${start} ➔ ${end}`);

      // Highlight target path
      setHighlightedNodeIds(new Set(data.nodes.map((n) => n.id)));
      setHighlightedLinkIds(
        new Set(data.links.map((l) => `${l.source}-${l.target}`)),
      );
    } catch (err: any) {
      console.error(err);
      setApiError(
        err.message ||
          `Failed to trace connection path between ${start} and ${end}`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Action in detail drawer: UBO
  const handleFindUBO = async (companyId: string) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const data = await api.getUBOChain(companyId);
      setGraphData(data);
      setCurrentQueryTitle(`UBO Chain for Company: ${companyId}`);

      setHighlightedNodeIds(new Set(data.nodes.map((n) => n.id)));
      setHighlightedLinkIds(
        new Set(data.links.map((l) => `${l.source}-${l.target}`)),
      );
      setSelectedNode(null); // close drawer
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || `Failed to trace UBO for ${companyId}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Action in detail drawer: Circular
  const handleFindCircular = async (companyId: string) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const data = await api.getCircularLoops(companyId);
      setGraphData(data);
      setCurrentQueryTitle(`Circular Loops involving: ${companyId}`);

      setHighlightedNodeIds(new Set(data.nodes.map((n) => n.id)));
      setHighlightedLinkIds(
        new Set(data.links.map((l) => `${l.source}-${l.target}`)),
      );
      setSelectedNode(null); // close drawer
    } catch (err: any) {
      console.error(err);
      setApiError(
        err.message || `No circular ownership loops found for ${companyId}`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Refetch database statistics
  const handleRefreshStats = async () => {
    if (!dbConnected) return;
    try {
      const dbStats = await api.getStats();
      setStats(dbStats);
    } catch (err) {
      console.error("Error refreshing stats:", err);
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row h-screen w-screen overflow-hidden bg-background">
      {/* LEFT COLUMN: Sidebar panel */}
      <div className="w-full md:w-96 flex flex-col border-r border-border bg-[#0e1525] p-5 gap-5 overflow-y-auto shrink-0">
        {/* App Branding */}
        <div>
          <h1 className="text-lg font-black tracking-wider text-slate-100 flex items-center gap-2">
            <span className="bg-gradient-to-r from-accent to-purple-500 bg-clip-text text-transparent">
              PROJECT AML
            </span>
          </h1>
          <p className="text-[10px] uppercase font-bold tracking-widest text-gray-500 mt-1">
            Corporate Network Investigator
          </p>
        </div>

        {/* Database connection badge */}
        <div className="flex items-center justify-between bg-[#080d17] rounded-xl px-4 py-2.5 border border-border">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-gray-400" />
            <span className="text-xs font-semibold text-slate-300">
              CognoDB Graph DB
            </span>
          </div>
          {dbConnected === null ? (
            <span className="flex h-2.5 w-2.5 rounded-full bg-gray-600 animate-pulse" />
          ) : dbConnected ? (
            <div className="flex items-center gap-1.5 bg-success/10 border border-success/30 px-2 py-0.5 rounded-full">
              <span className="flex h-2 w-2 rounded-full bg-success animate-ping" />
              <span className="text-[10px] font-bold text-success uppercase">
                Online
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-danger/10 border border-danger/30 px-2 py-0.5 rounded-full">
              <span className="flex h-2 w-2 rounded-full bg-danger" />
              <span className="text-[10px] font-bold text-danger uppercase">
                Offline
              </span>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        {dbConnected && stats && (
          <div className="grid grid-cols-2 gap-2 bg-[#080d17] border border-border p-3 rounded-xl">
            <div className="p-2 rounded bg-card/60 flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                <Building2 className="w-3 h-3 text-accent" /> Companies
              </span>
              <span className="text-base font-black text-slate-100 font-mono">
                {stats.company_count}
              </span>
            </div>
            <div className="p-2 rounded bg-card/60 flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                <Users className="w-3 h-3 text-warning" /> PEPs
              </span>
              <span className="text-base font-black text-warning font-mono">
                {stats.pep_count}
              </span>
            </div>
            <div className="p-2 rounded bg-card/60 flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                <MapPin className="w-3 h-3 text-success" /> Tax Havens
              </span>
              <span className="text-base font-black text-success font-mono">
                {stats.tax_haven_count}
              </span>
            </div>
            <div className="p-2 rounded bg-card/60 flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-bold uppercase">
                Total Edges
              </span>
              <span className="text-base font-black text-slate-400 font-mono">
                {stats.relationship_count}
              </span>
            </div>
          </div>
        )}

        {/* Search Panel */}
        <SearchPanel
          onSelectEntity={handleSelectEntity}
          onFindShortestPath={handleFindShortestPath}
          isLoading={isLoading}
        />

        {/* Scenario Selectors */}
        <ScenarioCards
          onSelectScenario={handleSelectScenario}
          selectedScenario={activeScenario}
        />
      </div>

      {/* RIGHT COLUMN: Canvas & Visualizer area */}
      <div className="flex-1 flex flex-col relative h-full">
        {/* Top Header details */}
        <div className="bg-[#0e1525] border-b border-border px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              {currentQueryTitle}
            </h2>
            <p className="text-[10px] text-gray-500 mt-0.5">
              Active Graph Data: {graphData.nodes.length} Nodes,{" "}
              {graphData.links.length} Edges
            </p>
          </div>

          <div className="flex items-center gap-2">
            {graphData.nodes.length > 0 && (
              <button
                onClick={() => {
                  setHighlightedNodeIds(new Set());
                  setHighlightedLinkIds(new Set());
                  setActiveScenario(null);
                  setSelectedNode(null);
                }}
                className="bg-border hover:bg-border/80 border border-border text-slate-300 text-xs px-3 py-1.5 rounded-lg transition-colors font-semibold"
              >
                Clear Highlights
              </button>
            )}

            {dbConnected && (
              <button
                onClick={async () => {
                  setIsLoading(true);
                  try {
                    const data = await api.getTaxHavens();
                    setGraphData(data);
                    setCurrentQueryTitle("Offshore Tax Haven Concentrations");
                    setHighlightedNodeIds(new Set());
                    setHighlightedLinkIds(new Set());
                    setActiveScenario(null);
                    setSelectedNode(null);
                  } catch (e: any) {
                    setApiError(e.message);
                  } finally {
                    setIsLoading(false);
                  }
                }}
                className="bg-accent/10 hover:bg-accent/20 border border-accent/20 text-accent text-xs px-3 py-1.5 rounded-lg transition-colors font-semibold"
              >
                Reset Visuals
              </button>
            )}
          </div>
        </div>

        {/* Alerts / Error banners */}
        {apiError && (
          <div className="m-4 bg-red-950/40 border border-red-900/60 p-4 rounded-xl flex gap-3 text-red-200 z-10 absolute left-4 right-4 shadow-lg">
            <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-xs font-bold uppercase tracking-wider">
                Investigator Warning
              </span>
              <p className="text-xs text-red-300/90 mt-1">{apiError}</p>
            </div>
            <button
              onClick={() => setApiError(null)}
              className="text-red-400 hover:text-red-200 text-xs font-bold font-mono"
            >
              Dismiss
            </button>
          </div>
        )}

        {dbConnected === false && (
          <div className="m-4 bg-yellow-950/40 border border-yellow-900/60 p-4 rounded-xl flex gap-3 text-yellow-200 z-10 absolute left-4 right-4 shadow-lg">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-xs font-bold uppercase tracking-wider">
                CognoDB Disconnected
              </span>
              <p className="text-xs text-yellow-300/90 mt-1">
                The visualizer is operating in offline mode. To resolve: 1. Make
                sure your CognoDB credentials match the <b>.env</b> file. 2. Run{" "}
                <b>python scripts/seed.py</b> to ensure constraints and test
                data exist. 3. Ensure your FastAPI server backend is running on{" "}
                <b>http://localhost:8000</b>.
              </p>
            </div>
          </div>
        )}

        {/* Visualizer Canvas Area */}
        <div className="flex-1 relative bg-[#070b13]">
          <GraphVisualizer
            data={graphData}
            onNodeClick={(node) => setSelectedNode(node)}
            selectedNodeId={selectedNode?.id}
            highlightedNodeIds={highlightedNodeIds}
            highlightedLinkIds={highlightedLinkIds}
          />

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-[#070b13]/60 flex items-center justify-center z-20 transition-opacity">
              <div className="flex items-center gap-3 bg-[#0e1525]/90 border border-border px-5 py-3.5 rounded-xl shadow-2xl">
                <RefreshCw className="w-5 h-5 text-accent animate-spin" />
                <span className="text-xs font-semibold text-slate-100">
                  Traversing Graph...
                </span>
              </div>
            </div>
          )}

          {/* Help Overlay */}
          {graphData.nodes.length > 0 && (
            <div className="absolute bottom-4 left-4 bg-[#0e1525]/80 backdrop-blur border border-border p-3 rounded-lg z-10 text-[10px] text-gray-400 flex flex-col gap-1 shadow-md">
              <span className="font-bold text-gray-300 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-accent" /> Canvas Guide
              </span>
              <span>• Left-click drag to pan the view.</span>
              <span>• Mouse scroll wheel to zoom in/out.</span>
              <span>• Click any node to open the Detail Inspector.</span>
              <span>• Use Scenario filters to isolate financial paths.</span>
            </div>
          )}
        </div>
      </div>

      {/* DRAWER: Hovering slide-out detail card on right */}
      {selectedNode && (
        <EntityDetails
          node={selectedNode}
          links={graphData.links}
          nodes={graphData.nodes}
          onClose={() => setSelectedNode(null)}
          onNavigateNode={handleSelectEntity}
          onFindUBO={handleFindUBO}
          onFindCircular={handleFindCircular}
        />
      )}
    </div>
  );
}
