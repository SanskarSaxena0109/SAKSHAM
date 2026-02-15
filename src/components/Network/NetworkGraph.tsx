import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Network, Zap, Filter, Info } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { ALL_PARCELS, GRAPH_EDGES } from '../../data/cgLandRecords';

interface Node {
  id: string;
  x: number;
  y: number;
  radius: number;
  riskScore: number;
  label: string;
  owner: string;
}

interface Edge {
  source: string;
  target: string;
  relationship: string;
  weight: number;
}

export function NetworkGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const { setSelectedParcel, getParcelById, setActiveTab } = useStore();

  // Create nodes from parcels
  const nodes: Node[] = ALL_PARCELS.map((parcel, index) => {
    const angle = (index / ALL_PARCELS.length) * 2 * Math.PI;
    const radius = 200 + Math.random() * 50;
    return {
      id: parcel.id,
      x: 400 + Math.cos(angle) * radius,
      y: 300 + Math.sin(angle) * radius,
      radius: 15 + (parcel.riskScore / 100) * 15,
      riskScore: parcel.riskScore,
      label: parcel.plotNo,
      owner: parcel.ownerName,
    };
  });

  const edges: Edge[] = GRAPH_EDGES;

  const getRiskColor = (score: number): string => {
    if (score >= 70) return '#ef4444';
    if (score >= 30) return '#f59e0b';
    return '#22c55e';
  };

  const getRelationshipColor = (relationship: string): string => {
    switch (relationship) {
      case 'adjacent': return '#60a5fa';
      case 'same_owner': return '#a78bfa';
      case 'same_industry': return '#34d399';
      case 'economic_link': return '#fbbf24';
      default: return '#6b7280';
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw edges
      edges.forEach((edge) => {
        const sourceNode = nodes.find(n => n.id === edge.source);
        const targetNode = nodes.find(n => n.id === edge.target);
        if (!sourceNode || !targetNode) return;

        ctx.beginPath();
        ctx.moveTo(sourceNode.x, sourceNode.y);
        ctx.lineTo(targetNode.x, targetNode.y);
        ctx.strokeStyle = getRelationshipColor(edge.relationship);
        ctx.lineWidth = edge.weight * 3;
        ctx.globalAlpha = 0.4;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Draw arrow
        const angle = Math.atan2(targetNode.y - sourceNode.y, targetNode.x - sourceNode.x);
        const midX = (sourceNode.x + targetNode.x) / 2;
        const midY = (sourceNode.y + targetNode.y) / 2;
        
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(
          midX - 10 * Math.cos(angle - Math.PI / 6),
          midY - 10 * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          midX - 10 * Math.cos(angle + Math.PI / 6),
          midY - 10 * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fillStyle = getRelationshipColor(edge.relationship);
        ctx.fill();
      });

      // Draw nodes
      nodes.forEach((node) => {
        // Glow effect for high risk
        if (node.riskScore >= 70) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = getRiskColor(node.riskScore);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.label, node.x, node.y);

        // Risk score below
        ctx.font = '9px sans-serif';
        ctx.fillStyle = '#9ca3af';
        ctx.fillText(`${node.riskScore}%`, node.x, node.y + node.radius + 12);
      });

      // Highlight selected/hovered node
      const highlightNode = hoveredNode || selectedNode;
      if (highlightNode) {
        ctx.beginPath();
        ctx.arc(highlightNode.x, highlightNode.y, highlightNode.radius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    };

    draw();

    // Mouse interaction
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const found = nodes.find(node => {
        const dx = node.x - x;
        const dy = node.y - y;
        return Math.sqrt(dx * dx + dy * dy) < node.radius;
      });

      setHoveredNode(found || null);
      canvas.style.cursor = found ? 'pointer' : 'default';
      draw();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const found = nodes.find(node => {
        const dx = node.x - x;
        const dy = node.y - y;
        return Math.sqrt(dx * dx + dy * dy) < node.radius;
      });

      if (found) {
        setSelectedNode(found);
        const parcel = getParcelById(found.id);
        if (parcel) {
          setSelectedParcel(parcel);
        }
      }
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
    };
  }, [nodes, edges, selectedNode, hoveredNode, getParcelById, setSelectedParcel]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Network className="text-cyan-400" />
              Graph Neural Network Visualization
            </h1>
            <p className="text-gray-400">Parcel relationship network and violation contagion model</p>
          </div>
          <button
            onClick={() => setActiveTab('map')}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium transition-colors"
          >
            View on Map
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Canvas */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="lg:col-span-3 bg-gray-800 rounded-xl border border-gray-700 overflow-hidden"
          >
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="font-semibold">Network Graph</h3>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Info size={14} />
                Click on nodes to view details
              </div>
            </div>
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              className="w-full bg-gray-900/50"
            />
          </motion.div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Legend */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-800 rounded-xl p-4 border border-gray-700"
            >
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Filter size={16} />
                Legend
              </h3>
              
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400 mb-2">Node Risk Level</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-red-500"></div>
                      <span className="text-sm">High Risk (70-100)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-orange-500"></div>
                      <span className="text-sm">Medium Risk (30-69)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-green-500"></div>
                      <span className="text-sm">Low Risk (0-29)</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-700 pt-3">
                  <p className="text-xs text-gray-400 mb-2">Edge Relationships</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-1 rounded bg-blue-400"></div>
                      <span className="text-sm">Adjacent</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-1 rounded bg-purple-400"></div>
                      <span className="text-sm">Same Owner</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-1 rounded bg-emerald-400"></div>
                      <span className="text-sm">Same Industry</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-1 rounded bg-yellow-400"></div>
                      <span className="text-sm">Economic Link</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* GNN Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gray-800 rounded-xl p-4 border border-gray-700"
            >
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Zap size={16} className="text-yellow-400" />
                GNN Model Info
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Architecture</span>
                  <span>GraphSAGE</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Layers</span>
                  <span>3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Hidden Dim</span>
                  <span>128</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Accuracy</span>
                  <span className="text-green-400">94.2%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">AUC-ROC</span>
                  <span className="text-green-400">0.967</span>
                </div>
              </div>
            </motion.div>

            {/* Selected Node Info */}
            {(selectedNode || hoveredNode) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-800 rounded-xl p-4 border border-cyan-500/50"
              >
                <h3 className="font-semibold mb-3">Selected Node</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Plot</span>
                    <span>{(selectedNode || hoveredNode)?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Owner</span>
                    <span className="text-right max-w-[150px] truncate">{(selectedNode || hoveredNode)?.owner}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Risk Score</span>
                    <span className={`font-bold ${
                      (selectedNode || hoveredNode)!.riskScore >= 70 ? 'text-red-400' :
                      (selectedNode || hoveredNode)!.riskScore >= 30 ? 'text-orange-400' : 'text-green-400'
                    }`}>
                      {(selectedNode || hoveredNode)?.riskScore}%
                    </span>
                  </div>
                  <button 
                    onClick={() => setActiveTab('map')}
                    className="w-full mt-2 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium transition-colors"
                  >
                    View on Map
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

