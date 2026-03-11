// ─────────────────────────────────────────
//  Trust Detector + Black Hole Detection
//  Monitors packet forwarding behavior
//  and flags/isolates malicious nodes
// ─────────────────────────────────────────

export class TrustDetector {
  constructor() {
    this.hist = {};        // forwarding history per node (sliding window)
    this.trust = {};       // current trust score per node (0.0 to 1.0)
    this.W = 25;           // sliding window size
    this.flagged = new Set();   // nodes suspected as black holes
    this.isolated = new Set();  // nodes confirmed and removed from routing
    this.log = [];              // detection event log
  }

  // Record a forwarding event for a node
  // ok = true means packet was forwarded, false means it was dropped
  record(nodeId, ok) {
    if (!this.hist[nodeId]) this.hist[nodeId] = [];
    this.hist[nodeId].push(ok ? 1 : 0);

    // Keep only last W events (sliding window)
    if (this.hist[nodeId].length > this.W) this.hist[nodeId].shift();

    // Update trust score
    const current = this.trust[nodeId] ?? 1.0;
    if (ok) {
      // Small trust recovery on successful forward
      this.trust[nodeId] = Math.min(1.0, current + 0.025);
    } else {
      // Larger trust penalty on drop
      this.trust[nodeId] = Math.max(0.0, current - 0.16);
    }
  }

  // Calculate drop rate for a node from its history window
  getDropRate(nodeId) {
    const h = this.hist[nodeId] || [];
    if (h.length < 3) return 0; // not enough data yet
    return 1 - h.reduce((a, b) => a + b, 0) / h.length;
  }

  // Get current trust score
  getTrust(nodeId) {
    return this.trust[nodeId] ?? 1.0;
  }

  // Run detection on all nodes — called every simulation tick
  // Flags nodes with high drop rate, isolates when trust collapses
  evaluate(allNodeIds, tick) {
    for (const nodeId of allNodeIds) {
      const dropRate = this.getDropRate(nodeId);
      const trustScore = this.getTrust(nodeId);

      if (dropRate >= 0.58 && !this.isolated.has(nodeId)) {
        // Drop rate exceeded threshold — flag as suspicious
        if (!this.flagged.has(nodeId)) {
          this.flagged.add(nodeId);
          this.log = [...this.log, {
            tick,
            node: nodeId,
            event: "FLAGGED",
            dr: +dropRate.toFixed(2),
            trust: +trustScore.toFixed(2)
          }];
        }

        // Trust collapsed below isolation threshold — remove from network
        if (trustScore < 0.18) {
          this.isolated.add(nodeId);
          this.log = [...this.log, {
            tick,
            node: nodeId,
            event: "ISOLATED",
            dr: +dropRate.toFixed(2),
            trust: +trustScore.toFixed(2)
          }];
        }
      } else if (this.flagged.has(nodeId) && dropRate < 0.25) {
        // Drop rate recovered — remove suspicion
        this.flagged.delete(nodeId);
      }
    }
  }
}
