'use client';

import React, { useEffect, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { GraphData, GraphNode, GraphLink } from '../lib/api';

interface GraphVisualizerProps {
  data: GraphData;
  onNodeClick: (node: GraphNode) => void;
  selectedNodeId?: string;
  highlightedNodeIds: Set<string>;
  highlightedLinkIds: Set<string>;
}

export default function GraphVisualizer({
  data,
  onNodeClick,
  selectedNodeId,
  highlightedNodeIds,
  highlightedLinkIds
}: GraphVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 500 });
  const [mounted, setMounted] = useState(false);

  // Set mounted state
  useEffect(() => {
    setMounted(true);
  }, []);

  // Monitor size of the parent container to keep the canvas properly scaled
  useEffect(() => {
    if (!containerRef.current) return;

    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth || 600,
          height: containerRef.current.clientHeight || 500
        });
      }
    };

    handleResize(); // Initial measurement

    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: width || 600,
          height: height || 500
        });
      }
    });

    observer.observe(containerRef.current);
    
    window.addEventListener('resize', handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Center and zoom graph to fit contents when data changes
  useEffect(() => {
    if (graphRef.current && data.nodes.length > 0) {
      setTimeout(() => {
        graphRef.current.zoomToFit(400, 50);
      }, 200);
    }
  }, [data]);

  // Determine node size based on type
  const getNodeRadius = (node: any) => {
    if (node.label === 'Jurisdiction') return 9;
    if (node.label === 'Company') return 7;
    return 6; // Person
  };

  // Node coloring strategy based on properties
  const getNodeColor = (node: any) => {
    const isHighlighted = highlightedNodeIds.size === 0 || highlightedNodeIds.has(node.id);
    
    if (node.label === 'Jurisdiction') {
      const isTaxHaven = node.properties?.is_tax_haven;
      if (!isHighlighted) return 'rgba(16, 185, 129, 0.15)'; // Green faded
      return isTaxHaven ? '#10b981' : '#059669'; // High-vis Emerald
    }
    
    if (node.label === 'Company') {
      const risk = node.properties?.risk_score || 0;
      if (!isHighlighted) return 'rgba(59, 130, 246, 0.15)'; // Blue faded
      if (risk >= 70) return '#ef4444'; // Red for high risk
      if (risk >= 40) return '#f97316'; // Orange for moderate risk
      return '#3b82f6'; // Bright blue
    }
    
    if (node.label === 'Person') {
      const isPep = node.properties?.is_pep;
      if (!isHighlighted) return 'rgba(168, 85, 247, 0.15)'; // Purple faded
      return isPep ? '#eab308' : '#a855f7'; // Gold for PEP, purple for normal person
    }

    return '#94a3b8';
  };

  // Custom canvas rendering for nodes
  const nodeCanvasObject = (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
    const r = getNodeRadius(node);
    const color = getNodeColor(node);
    const isSelected = selectedNodeId === node.id;
    const isHighlighted = highlightedNodeIds.size === 0 || highlightedNodeIds.has(node.id);

    // Draw shadow / glow for selected or PEP/High-risk nodes
    if (isSelected && isHighlighted) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 4, 0, 2 * Math.PI, false);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.fill();
    } else if (node.properties?.is_pep && isHighlighted) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 3, 0, 2 * Math.PI, false);
      ctx.fillStyle = 'rgba(234, 179, 8, 0.25)';
      ctx.fill();
    } else if (node.label === 'Company' && (node.properties?.risk_score || 0) >= 70 && isHighlighted) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 3, 0, 2 * Math.PI, false);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fill();
    }

    // Main Circle
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI, false);
    ctx.fillStyle = color;
    ctx.fill();

    // Border
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.strokeStyle = isSelected 
      ? '#ffffff' 
      : isHighlighted 
        ? 'rgba(255, 255, 255, 0.8)' 
        : 'rgba(255, 255, 255, 0.15)';
    ctx.stroke();

    // Node Label (only when zoomed in enough or hovered)
    const label = node.properties?.name || node.properties?.code || node.id;
    const fontSize = 11 / globalScale;
    
    if (globalScale > 1.2 || isSelected || highlightedNodeIds.has(node.id)) {
      ctx.font = `${fontSize}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      
      // Draw background box for text legibility
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(10, 15, 29, 0.75)';
      ctx.fillRect(node.x - textWidth/2 - 2, node.y + r + 2, textWidth + 4, fontSize + 2);

      // Text color
      ctx.fillStyle = isHighlighted ? '#f1f5f9' : 'rgba(241, 245, 249, 0.3)';
      ctx.fillText(label, node.x, node.y + r + 3);
    }
  };

  // Node hover tooltips
  const nodeLabel = (node: any) => {
    const name = node.properties?.name || node.id;
    const label = node.label;
    let extra = '';
    if (label === 'Company') {
      extra = `<br/>Jurisdiction: <b>${node.properties.country || node.properties.jurisdiction}</b><br/>Risk Score: <b class="${node.properties.risk_score >= 70 ? 'text-red-500' : 'text-blue-500'}">${node.properties.risk_score}</b>`;
    } else if (label === 'Person') {
      extra = `<br/>PEP: <b>${node.properties.is_pep ? 'Yes' : 'No'}</b><br/>Net Worth: <b>$${(node.properties.net_worth || 0).toLocaleString()}</b>`;
    } else if (label === 'Jurisdiction') {
      extra = `<br/>Tax Haven: <b>${node.properties.is_tax_haven ? 'Yes' : 'No'}</b>`;
    }
    return `<div class="bg-card border border-border p-2 rounded shadow text-slate-100 text-xs font-sans">
      <span class="text-gray-400 text-[10px] uppercase font-bold">${label}</span><br/>
      <span class="text-sm font-semibold">${name}</span>
      ${extra}
    </div>`;
  };

  // Link tooltip
  const linkLabel = (link: any) => {
    const type = link.type;
    let details = '';
    if (type === 'OWNS') {
      details = `Ownership: <b>${link.properties.percentage}%</b><br/>Shares: <b>${(link.properties.shares || 0).toLocaleString()}</b>`;
    } else if (type === 'DIRECTOR_OF') {
      details = `Appointed: <b>${link.properties.appointed_date || 'N/A'}</b>`;
    }
    return `<div class="bg-card border border-border p-2 rounded shadow text-slate-100 text-xs font-sans">
      <span class="text-gray-400 text-[10px] uppercase font-bold">Relationship</span><br/>
      <span class="text-sm font-semibold">${type}</span><br/>
      ${details}
    </div>`;
  };

  // Determine Link styling
  const getLinkColor = (link: any) => {
    const linkId = `${link.source.id || link.source}-${link.target.id || link.target}`;
    const isHighlighted = highlightedLinkIds.size === 0 || highlightedLinkIds.has(linkId);
    
    if (!isHighlighted) return 'rgba(31, 45, 77, 0.1)';
    
    if (link.type === 'OWNS') return '#3b82f6'; // Blue
    if (link.type === 'DIRECTOR_OF') return '#eab308'; // Gold
    return '#10b981'; // Green for LOCATED_IN
  };

  const getLinkWidth = (link: any) => {
    const linkId = `${link.source.id || link.source}-${link.target.id || link.target}`;
    const isHighlighted = highlightedLinkIds.size === 0 || highlightedLinkIds.has(linkId);
    
    let baseWidth = 1.5;
    if (link.type === 'OWNS') {
      const pct = link.properties?.percentage || 0;
      baseWidth += pct / 50; // Thicker line for higher ownership
    }
    return isHighlighted ? baseWidth : 0.5;
  };

  if (!mounted) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#070b13]">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 rounded-full border-4 border-t-accent border-border animate-spin mb-4" />
          <p className="text-gray-400 text-sm">Initializing graph engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-[#070b13]">
      {data.nodes.length === 0 ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 z-10 pointer-events-none">
          <p className="text-gray-400 text-base max-w-xs">
            No entities selected. Select an AML playbook scenario or search for an entity to begin visualization.
          </p>
        </div>
      ) : null}
      
      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        width={dimensions.width}
        height={dimensions.height}
        nodeCanvasObject={nodeCanvasObject}
        nodePointerAreaPaint={(node: any, color, ctx) => {
          const r = getNodeRadius(node) + 2;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x, node.y, r, 0, 2 * Math.PI, false);
          ctx.fill();
        }}
        nodeLabel={nodeLabel}
        linkLabel={linkLabel}
        onNodeClick={(node: any) => onNodeClick(node as GraphNode)}
        linkColor={getLinkColor}
        linkWidth={getLinkWidth}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={(link: any) => {
          const linkId = `${link.source.id || link.source}-${link.target.id || link.target}`;
          return highlightedLinkIds.has(linkId) ? 2 : 0;
        }}
        linkDirectionalParticleSpeed={0.005}
        linkDirectionalParticleWidth={2}
        linkDirectionalParticleColor={() => '#ffffff'}
        cooldownTicks={100}
        d3VelocityDecay={0.4}
      />
    </div>
  );
}
