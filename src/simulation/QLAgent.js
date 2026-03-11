// QLAgent.js — Q-Learning Routing Algorithm
// Learns optimal paths by avoiding black hole nodes over time

export class QLAgent {
  constructor() {
    this.alpha = 0.15;       // learning rate
    this.gamma = 0.9;        // discount factor
    this.epsilon = 0.4;      // exploration rate (starts high, decays over time)
    this.epsilonMin = 0.05;  // minimum exploration
    this.epsilonDecay = 0.991;
    this.Q = new Map();      // Q-table: stores reward value for each (state, action) pair
    this.steps = 0;
    this.rewardHistory = [];
  }

  // Get Q-value for a (current, destination, next) triplet
  q(cur, dst, next) {
    return this.Q.get(`${cur},${dst},${next}`) || 0;
  }

  // Choose next hop using epsilon-greedy strategy
  // High epsilon = explore randomly, Low epsilon = exploit learned paths
  choose(cur, dst, neighbors, trust, isolated, rng) {
    const valid = neighbors.filter(n => !isolated.has(n));
    if (!valid.length) return null;

    if (rng() < this.epsilon) {
      // EXPLORE: pick randomly but weighted by trust score
      // Nodes with higher trust are more likely to be chosen
      const weights = valid.map(n => Math.max(0.01, trust[n] ?? 0.5));
      const total = weights.reduce((a, b) => a + b, 0);
      let r = rng() * total;
      for (let i = 0; i < valid.length; i++) {
        r -= weights[i];
        if (r <= 0) return valid[i];
      }
      return valid[valid.length - 1];
    }

    // EXPLOIT: pick the neighbor with highest Q-value (learned best path)
    return valid.reduce((best, n) =>
      this.q(cur, dst, n) > this.q(cur, dst, best) ? n : best,
      valid[0]
    );
  }

  // Update Q-table after each routing decision
  // reward is negative for drops (-10), slightly negative for hops (-1)
  update(cur, dst, action, reward, nextNode, nextNeighbors, trust, isolated) {
    const validNext = nextNeighbors.filter(n => !isolated.has(n));
    const bestNext = validNext.length
      ? Math.max(...validNext.map(n => this.q(nextNode, dst, n)))
      : 0;

    const key = `${cur},${dst},${action}`;
    const oldVal = this.Q.get(key) || 0;

    // Bellman equation: Q(s,a) = Q(s,a) + α * (reward + γ * maxQ(s') - Q(s,a))
    this.Q.set(key, oldVal + this.alpha * (reward + this.gamma * bestNext - oldVal));

    this.steps++;
    if (this.epsilon > this.epsilonMin) this.epsilon *= this.epsilonDecay;

    this.rewardHistory.push(reward);
    if (this.rewardHistory.length > 200) this.rewardHistory.shift();
  }

  // Average reward over last 30 steps — closer to 0 means agent found optimal paths
  avgReward() {
    if (!this.rewardHistory.length) return 0;
    const last = this.rewardHistory.slice(-30);
    return +(last.reduce((a, b) => a + b, 0) / last.length).toFixed(2);
  }
}