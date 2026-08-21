'use client';

import React from 'react';
import { GraphNode, GraphLink } from '../lib/api';
import { 
  Building2, 
  User, 
  MapPin, 
  AlertTriangle, 
  TrendingUp, 
  Calendar, 
  DollarSign, 
  Globe, 
  ShieldAlert,
  ArrowRight,
  Sparkles,
  RefreshCw,
  X
} from 'lucide-react';

interface EntityDetailsProps {
  node: GraphNode;
  links: GraphLink[];
  nodes: GraphNode[];
  onClose: () => void;
  onNavigateNode: (nodeId: string) => void;
  onFindUBO: (companyId: string) => void;
  onFindCircular: (companyId: string) => void;
}

export default function EntityDetails({
  node,
  links,
  nodes,
  onClose,
  onNavigateNode,
  onFindUBO,
  onFindCircular
}: EntityDetailsProps) {
  const { id, label, properties } = node;

  // Filter links related to this node
  const connectedLinks = links.filter(
    (link) => {
      const sourceId = typeof link.source === 'object' ? (link.source as any).id : link.source;
      const targetId = typeof link.target === 'object' ? (link.target as any).id : link.target;
      return sourceId === id || targetId === id;
    }
  );

  const getNeighborName = (neighborId: string) => {
    const neighbor = nodes.find((n) => n.id === neighborId);
    return neighbor ? neighbor.properties.name || neighbor.properties.code || neighborId : neighborId;
  };

  const getNeighborLabel = (neighborId: string) => {
    const neighbor = nodes.find((n) => n.id === neighborId);
    return neighbor ? neighbor.label : '';
  };

  return (
    <div className="flex flex-col h-full bg-card border-l border-border text-slate-100 w-full md:w-96 shadow-2xl overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-[#0e1525]">
        <div className="flex items-center gap-2">
          {label === 'Company' && <Building2 className="w-5 h-5 text-accent" />}
          {label === 'Person' && <User className="w-5 h-5 text-warning" />}
          {label === 'Jurisdiction' && <MapPin className="w-5 h-5 text-success" />}
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 bg-border px-2 py-0.5 rounded">
            {label}
          </span>
        </div>
        <button 
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-border rounded"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content */}
      <div className="p-5 flex-1 flex flex-col gap-6">
        {/* Title */}
        <div>
          <h2 className="text-xl font-bold text-slate-50 leading-tight">
            {properties.name || properties.code || id}
          </h2>
          <p className="text-xs text-gray-500 mt-1 font-mono">Entity ID: {id}</p>
        </div>

        {/* Risk Indicators / Highlights */}
        {label === 'Company' && (
          <div className="bg-[#1a1122] border border-[#ef444433] rounded-lg p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-danger animate-pulse" />
                AML Risk Profile
              </span>
              <span className={`text-lg font-black ${
                properties.risk_score >= 70 ? 'text-danger' : 
                properties.risk_score >= 40 ? 'text-orange-500' : 'text-success'
              }`}>
                {properties.risk_score}%
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-border rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${
                  properties.risk_score >= 70 ? 'bg-danger' : 
                  properties.risk_score >= 40 ? 'bg-orange-500' : 'bg-success'
                }`}
                style={{ width: `${properties.risk_score}%` }}
              />
            </div>
            {properties.risk_score >= 70 && (
              <p className="text-[11px] text-red-300/80 leading-relaxed mt-1">
                CRITICAL: High AML risk. Subject to multi-hop checks and ultimate beneficial owner (UBO) audit.
              </p>
            )}
          </div>
        )}

        {label === 'Person' && properties.is_pep && (
          <div className="bg-[#1f1a10] border border-[#eab30833] rounded-lg p-4 flex items-center gap-3">
            <div className="bg-[#eab3081a] p-2 rounded-md">
              <ShieldAlert className="w-6 h-6 text-warning" />
            </div>
            <div>
              <span className="text-xs font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded">
                PEP (Politically Exposed Person)
              </span>
              <p className="text-[11px] text-yellow-200/80 mt-1 leading-relaxed">
                Enhanced Due Diligence (EDD) required. Higher potential risk for money laundering.
              </p>
            </div>
          </div>
        )}

        {/* Properties Details List */}
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Properties</h3>
          <div className="bg-[#0e1525] rounded-lg p-3 border border-border flex flex-col gap-3 text-sm">
            {label === 'Company' && (
              <>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-gray-400 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Jurisdiction</span>
                  <span className="font-medium">{properties.country}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-gray-400 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Incorporation</span>
                  <span className="font-medium font-mono">{properties.incorporation_date}</span>
                </div>
              </>
            )}

            {label === 'Person' && (
              <>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-gray-400 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Nationality</span>
                  <span className="font-medium">{properties.nationality}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-gray-400 flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> Net Worth</span>
                  <span className="font-medium font-mono">${(properties.net_worth || 0).toLocaleString()}</span>
                </div>
              </>
            )}

            {label === 'Jurisdiction' && (
              <>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-gray-400 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Tax Haven Status</span>
                  <span className={`font-semibold ${properties.is_tax_haven ? 'text-danger' : 'text-success'}`}>
                    {properties.is_tax_haven ? 'YES (High Risk)' : 'NO'}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Traversal Tools (Actions) */}
        {label === 'Company' && (
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Investigator Actions</h3>
            <button
              onClick={() => onFindUBO(id)}
              className="flex items-center justify-between text-left w-full bg-accent/10 border border-accent/30 hover:bg-accent/25 hover:border-accent text-accent px-4 py-2.5 rounded-lg text-sm transition-all font-medium group"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Trace UBO Chain
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => onFindCircular(id)}
              className="flex items-center justify-between text-left w-full bg-orange-500/10 border border-orange-500/30 hover:bg-orange-500/25 hover:border-orange-500 text-orange-400 px-4 py-2.5 rounded-lg text-sm transition-all font-medium group"
            >
              <span className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin-slow" /> Detect Circular Holding
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {/* Connected Network (Neighbors) */}
        <div className="flex-1 flex flex-col gap-3">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Direct Connections</h3>
          <div className="flex-1 overflow-y-auto max-h-52 bg-[#0e1525] rounded-lg border border-border p-2">
            {connectedLinks.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">No direct connections visualized.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {connectedLinks.map((link, idx) => {
                  const sId = typeof link.source === 'object' ? (link.source as any).id : link.source;
                  const tId = typeof link.target === 'object' ? (link.target as any).id : link.target;
                  
                  const isOutgoing = sId === id;
                  const partnerId = isOutgoing ? tId : sId;
                  const partnerName = getNeighborName(partnerId);
                  const partnerLabel = getNeighborLabel(partnerId);
                  
                  let labelDetails = link.type;
                  if (link.type === 'OWNS') {
                    labelDetails = `${link.properties.percentage}% Owner`;
                  } else if (link.type === 'DIRECTOR_OF') {
                    labelDetails = 'Director';
                  } else if (link.type === 'LOCATED_IN') {
                    labelDetails = 'Registered In';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => onNavigateNode(partnerId)}
                      className="flex items-center justify-between w-full text-left p-2 rounded hover:bg-[#16213a] transition-all group"
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-slate-200 group-hover:text-accent transition-colors truncate max-w-[200px]">
                          {partnerName}
                        </span>
                        <span className="text-[10px] text-gray-500 capitalize">{partnerLabel}</span>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          link.type === 'OWNS' ? 'text-accent bg-accent/10' :
                          link.type === 'DIRECTOR_OF' ? 'text-warning bg-warning/10' : 'text-success bg-success/10'
                        }`}>
                          {labelDetails}
                        </span>
                        <span className="text-[9px] text-gray-600 font-mono mt-0.5">
                          {isOutgoing ? 'outgoing' : 'incoming'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
