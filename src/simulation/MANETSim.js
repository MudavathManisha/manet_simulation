// ─────────────────────────────────────────
//  MANET Simulation Engine
//  Generates the mock dataset:
//  - Dynamic network topology
//  - Packet transmission logs
//  - Black hole attack injection
//  - Q-Learning based routing
//  - Trust evaluation per node
// ─────────────────────────────────────────

import { QLAgent } from "./QLAgent.js";
import { TrustDetector } from "./TrustDetector.js";

// Seeded random number generator (reproducible results)
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Gaussian random for node mobility
function gaussRand(rng) {
  let u = 0, v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Euclidean distance between two nodes
function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export class MANETSim {
  constructor(numNodes = 12, numMal = 2, area = 520, seed = 42) {
    this.N = numNodes;
    this.numMal = numMal;
    this.area = area;
    this.TX = 200;           // transmission range
    this.rng = seededRand(seed);
    this.baseRng = seededRand(seed + 9999); // independent RNG for baseline

    // Simulation state
    this.tick = 0;
    this.pktId = 0;

    // Packet counters
    this.sent = 0;
    this.delivered = 0;
    this.dropped = 0;
    this.totalDelay = 0;
    this.delayCount = 0;
    this.preIsoDrops = 0;   // drops before any BH isolated
    this.postIsoDrops = 0;  // drops after BH isolated

    // Baseline (no-AI) counters for comparison
    this.baseSent = 0;
    this.baseDelivered = 0;

    // History arrays for charts
    this.pdrHist = [];
    this.delayHist = [];
    this.trustHist = [];
    this.pdrCompare = [];
    this.rewardHist = [];
    this.throughputHist = [];
    this.overheadHist = [];

    // Animation data
    this.activeAnims = [];
    this.dropEvents = [];
    this.recentPaths = [];

    // Generate nodes — all start as NORMAL (no one knows who is malicious)
    this.nodes = Array.from({ length: numNodes }, (_, i) => ({
      id: i,
      x: 55 + this.rng() * (area - 110),
      y: 55 + this.rng() * (area - 110),
      trust: 1.0,
      isMal: false,         // internal truth — hidden from visualization
      isIsolated: false,
      isDetected: false,
      role: "normal",       // starts normal — changes only after detection
      fwd: 0,
      drop: 0,
      recv: 0,
    }));

    // Build adjacency list (graph topology based on TX range)
    this.adj = Array.from({ length: numNodes }, () => []);
    this._buildTopology();

    // Inject black hole attackers — isMal=true but role stays "normal"
    // They will blend in initially and only be revealed through behavior
    this.malIds = new Set();
    const pool = [...Array(numNodes).keys()].sort(() => this.rng() - 0.5);
    for (let i = 0; i < numMal; i++) {
      const id = pool[i];
      this.malIds.add(id);
      this.nodes[id].isMal = true; // hidden flag — not shown visually yet
    }

    // Initialize AI modules
    this.agent = new QLAgent();       // Q-Learning routing agent
    this.td = new TrustDetector();    // Trust + black hole detector

    // All nodes start fully trusted
    for (let i = 0; i < numNodes; i++) this.td.trust[i] = 1.0;
  }

  // Build graph topology — connect nodes within TX range
  // Equivalent to NetworkX: G.add_edge(i, j) for nodes within range
  _buildTopology() {
    this.adj = Array.from({ length: this.N }, () => []);
    for (let i = 0; i < this.N; i++) {
      for (let j = i + 1; j < this.N; j++) {
        if (dist(this.nodes[i], this.nodes[j]) <= this.TX) {
          this.adj[i].push(j);
          this.adj[j].push(i);
        }
      }
    }
  }

  // Route a packet using Q-Learning agent
  // Returns: { delivered, hops, dropAt, delay, avoidedBH }
  _routePacket(src, dst) {
    const hops = [src];
    let cur = src;
    const visited = new Set([src]);
    let dropAt = null;
    let avoidedBH = false;

    for (let hop = 0; hop < this.N; hop++) {
      if (cur === dst) return { delivered: true, hops, dropAt, delay: hops.length, avoidedBH };

      const neighbors = this.adj[cur].filter(n => !visited.has(n));
      if (!neighbors.length) return { delivered: false, hops, dropAt: cur, delay: 0, avoidedBH };

      // Q-Learning agent chooses next hop based on learned Q-values and trust
      const next = this.agent.choose(cur, dst, neighbors, this.td.trust, this.td.isolated, this.rng);
      if (next === null) return { delivered: false, hops, dropAt: cur, delay: 0, avoidedBH };

      // Check if RL avoided a suspicious neighbor (learned behavior)
      const suspiciousNeighbors = neighbors.filter(n => (this.td.trust[n] ?? 1) < 0.5 && !this.td.isolated.has(n));
      if (suspiciousNeighbors.length > 0 && !suspiciousNeighbors.includes(next)) {
        avoidedBH = true;
      }

      // Black hole attack — malicious node drops packet with 88% probability
      if (this.nodes[next].isMal && !this.nodes[next].isIsolated) {
        if (this.rng() < 0.88) {
          this.nodes[next].drop++;
          this.td.record(next, false); // record drop — trust starts decaying
          this.agent.update(cur, dst, next, -10, next, [], this.td.trust, this.td.isolated); // heavy penalty
          return { delivered: false, hops: [...hops, next], dropAt: next, delay: 0, avoidedBH };
        }
      }

      // Normal forwarding
      this.nodes[next].fwd++;
      this.td.record(next, true);
      const trustPenalty = -1.5 * (1 - (this.td.trust[next] ?? 1));
      this.agent.update(cur, dst, next, -1 + trustPenalty, next, this.adj[next], this.td.trust, this.td.isolated);

      hops.push(next);
      visited.add(next);
      cur = next;
    }

    return { delivered: false, hops, dropAt: cur, delay: 0, avoidedBH };
  }

  // Naive baseline routing — random next hop, no AI, no trust awareness
  // Used to compare PDR against our RL system
  _routeNaive(src, dst) {
    let cur = src;
    const visited = new Set([src]);
    for (let hop = 0; hop < this.N; hop++) {
      if (cur === dst) return true;
      const neighbors = this.adj[cur].filter(n => !visited.has(n));
      if (!neighbors.length) return false;
      const next = neighbors[Math.floor(this.baseRng() * neighbors.length)];
      if (this.nodes[next].isMal) {
        if (this.baseRng() < 0.88) return false; // dropped — no way to avoid
      }
      visited.add(next);
      cur = next;
    }
    return false;
  }

  // Advance simulation by one tick
  // Generates mock dataset: packet logs, trust updates, detection events
  step(packetsPerTick = 3) {
    this.tick++;

    // Node mobility — topology changes every 7 ticks (dynamic MANET behavior)
    if (this.tick % 7 === 0) {
      for (const n of this.nodes) {
        if (!n.isIsolated) {
          n.x = Math.max(35, Math.min(this.area - 35, n.x + gaussRand(this.rng) * 7));
          n.y = Math.max(35, Math.min(this.area - 35, n.y + gaussRand(this.rng) * 7));
        }
      }
      this._buildTopology(); // rebuild graph after mobility
    }

    // Generate and route packets — this is the core simulation loop
    const packets = [];
    for (let i = 0; i < packetsPerTick; i++) {
      let src = Math.floor(this.rng() * this.N), dst;
      do { dst = Math.floor(this.rng() * this.N); } while (dst === src);

      this.sent++;

      // Route using RL agent
      const result = this._routePacket(src, dst);

      if (result.delivered) {
        this.delivered++;
        this.nodes[dst].recv++;
        this.totalDelay += result.delay;
        this.delayCount++;
      } else {
        this.dropped++;
        if (this.td.isolated.size > 0) this.postIsoDrops++;
        else this.preIsoDrops++;

        // Record drop location for canvas burst animation
        if (result.dropAt != null) {
          const dropNode = this.nodes[result.dropAt];
          if (dropNode) {
            this.dropEvents = [...this.dropEvents, {
              x: dropNode.x, y: dropNode.y,
              tick: this.tick, id: this.pktId
            }];
          }
        }
      }

      // Route same packet with naive baseline for comparison
      this.baseSent++;
      if (this._routeNaive(src, dst)) this.baseDelivered++;

      const pkt = {
        id: ++this.pktId, src, dst,
        hops: result.hops,
        delivered: result.delivered,
        dropAt: result.dropAt,
        avoidedBH: result.avoidedBH
      };
      packets.push(pkt);
      this.recentPaths = [{ ...pkt, tick: this.tick }, ...this.recentPaths.slice(0, 19)];

      if (result.hops.length > 1) {
        this.activeAnims = [...this.activeAnims, {
          id: this.pktId,
          hops: [...result.hops],
          progress: 0,
          speed: 0.045 + this.rng() * 0.03,
          delivered: result.delivered,
          dropAt: result.dropAt,
          done: false
        }];
      }
    }

    // Trim animation arrays
    if (this.dropEvents.length > 40) this.dropEvents = this.dropEvents.slice(-30);
    if (this.activeAnims.length > 55) this.activeAnims = this.activeAnims.slice(-40);

    // Run trust evaluation + black hole detection on all nodes
    this.td.evaluate([...Array(this.N).keys()], this.tick);

    // Update node states based on detection results
    for (let i = 0; i < this.N; i++) {
      const n = this.nodes[i];
      n.trust = +(this.td.trust[i] ?? 1).toFixed(3);
      n.isDetected = this.td.flagged.has(i);
      n.isIsolated = this.td.isolated.has(i);
      // Role only changes after detection — never exposed from isMal directly
      if (n.isIsolated) n.role = "isolated";
      else if (n.isDetected) n.role = "suspected";
      else n.role = "normal";
    }

    // Calculate performance metrics
    const pdr = this.delivered / Math.max(1, this.sent);
    const basePdr = this.baseDelivered / Math.max(1, this.baseSent);
    const avgDelay = this.delayCount ? this.totalDelay / this.delayCount : 0;
    const avgTrust = this.nodes.reduce((a, n) => a + n.trust, 0) / this.N;
    const detRate = this.malIds.size > 0 ? (this.td.isolated.size / this.malIds.size * 100) : 0;
    const throughput = this.delivered / Math.max(1, this.tick);
    const t = this.tick;

    // Append to history arrays for charts
    this.pdrHist = [...this.pdrHist, { t, value: +(pdr * 100).toFixed(1) }];
    this.delayHist = [...this.delayHist, { t, value: +avgDelay.toFixed(2) }];
    this.trustHist = [...this.trustHist, { t, value: +avgTrust.toFixed(3) }];
    this.pdrCompare = [...this.pdrCompare, { t, withAI: +(pdr * 100).toFixed(1), noAI: +(basePdr * 100).toFixed(1) }];
    this.rewardHist = [...this.rewardHist, { t, value: this.agent.avgReward() }];
    this.throughputHist = [...this.throughputHist, { t, value: +throughput.toFixed(2) }];
    this.overheadHist = [...this.overheadHist, { t, epsilon: +(this.agent.epsilon * 100).toFixed(1) }];

    // Trim history to last 80 ticks
    if (this.pdrHist.length > 80) this.pdrHist = this.pdrHist.slice(-80);
    if (this.delayHist.length > 80) this.delayHist = this.delayHist.slice(-80);
    if (this.trustHist.length > 80) this.trustHist = this.trustHist.slice(-80);
    if (this.pdrCompare.length > 80) this.pdrCompare = this.pdrCompare.slice(-80);
    if (this.rewardHist.length > 80) this.rewardHist = this.rewardHist.slice(-80);
    if (this.throughputHist.length > 80) this.throughputHist = this.throughputHist.slice(-80);
    if (this.overheadHist.length > 80) this.overheadHist = this.overheadHist.slice(-80);

    return this._buildSnapshot(packets, pdr, basePdr, avgDelay, avgTrust, detRate, throughput);
  }

  // Build snapshot object — this is the "dataset" the dashboard reads
  _buildSnapshot(packets, pdr, basePdr, avgDelay, avgTrust, detRate, throughput) {
    return {
      tick: this.tick,
      nodes: this.nodes.map(n => ({ ...n })),
      adj: this.adj,
      activeAnims: this.activeAnims,
      dropEvents: this.dropEvents,
      packets,
      recentPaths: this.recentPaths.slice(0, 12),
      metrics: {
        sent: this.sent,
        delivered: this.delivered,
        dropped: this.dropped,
        pdr: +(pdr * 100).toFixed(1),
        basePdr: +(basePdr * 100).toFixed(1),
        pdrGain: +((pdr - basePdr) * 100).toFixed(1),
        avgDelay: +avgDelay.toFixed(2),
        avgTrust: +avgTrust.toFixed(3),
        bhDetected: this.td.flagged.size,
        isolated: this.td.isolated.size,
        epsilon: +this.agent.epsilon.toFixed(3),
        qSteps: this.agent.steps,
        preDrops: this.preIsoDrops,
        postDrops: this.postIsoDrops,
        throughput: +throughput.toFixed(2),
        detectionRate: +detRate.toFixed(0),
        avgReward: this.agent.avgReward(),
      },
      pdrHist: this.pdrHist,
      delayHist: this.delayHist,
      trustHist: this.trustHist,
      pdrCompare: this.pdrCompare,
      rewardHist: this.rewardHist,
      throughputHist: this.throughputHist,
      overheadHist: this.overheadHist,
      detLog: this.td.log.slice(-12),
      malIds: [...this.malIds],
    };
  }

  // Initial snapshot before simulation starts
  init() {
    return this._buildSnapshot([], 0, 0, 0, 1, 0, 0);
  }
}
