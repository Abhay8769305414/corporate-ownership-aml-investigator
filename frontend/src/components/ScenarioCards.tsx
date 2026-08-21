'use client';

import React from 'react';
import { 
  ShieldAlert, 
  RefreshCw, 
  Users, 
  Map, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';

interface ScenarioCardsProps {
  onSelectScenario: (scenario: string, details?: any) => void;
  selectedScenario: string | null;
}

export default function ScenarioCards({
  onSelectScenario,
  selectedScenario
}: ScenarioCardsProps) {
  const scenarios = [
    {
      id: 'ubo',
      title: 'UBO & Multi-Hop Traversal',
      description: 'Trace ultimate human beneficial owners (UBO) controlling Nova Retail Corp across a 3-hop chain.',
      icon: ShieldAlert,
      color: 'text-accent border-accent/20 bg-accent/5 hover:bg-accent/10',
      activeColor: 'border-accent bg-accent/15 ring-1 ring-accent'
    },
    {
      id: 'circular',
      title: 'Circular Ownership Loop',
      description: 'Identify complex circular shareholding (Apex Holdings -> Vertex Int -> Zenith Ent -> Apex Holdings).',
      icon: RefreshCw,
      color: 'text-orange-400 border-orange-500/20 bg-orange-500/5 hover:bg-orange-500/10',
      activeColor: 'border-orange-500 bg-orange-500/15 ring-1 ring-orange-500'
    },
    {
      id: 'nominee',
      title: 'Nominee Director Network',
      description: 'Detect shared nominee directors (Juan Ortega) managing multiple shell companies in tax havens.',
      icon: Users,
      color: 'text-yellow-400 border-yellow-500/20 bg-yellow-500/5 hover:bg-yellow-500/10',
      activeColor: 'border-yellow-500 bg-yellow-500/15 ring-1 ring-yellow-500'
    },
    {
      id: 'tax_havens',
      title: 'Tax Haven Offshore Risks',
      description: 'Highlight entities and owner connections registered in offshore tax havens (Cayman, BVI, Panama).',
      icon: Map,
      color: 'text-success border-success/20 bg-success/5 hover:bg-success/10',
      activeColor: 'border-success bg-success/15 ring-1 ring-success'
    }
  ];

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
        AML Investigator Playbook
      </h3>
      <div className="grid grid-cols-1 gap-2.5">
        {scenarios.map((scenario) => {
          const Icon = scenario.icon;
          const isActive = selectedScenario === scenario.id;

          return (
            <button
              key={scenario.id}
              onClick={() => onSelectScenario(scenario.id)}
              className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                isActive ? scenario.activeColor : scenario.color
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-100">
                  <Icon className={`w-4 h-4 ${isActive ? 'animate-pulse' : ''}`} />
                  {scenario.title}
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <p className="text-[11px] text-gray-400 leading-normal">
                {scenario.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
