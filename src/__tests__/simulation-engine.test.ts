import { describe, it, expect } from 'vitest';
import { runSimulationStep } from '@/shared/simulation/engine';
import type { SimulationInput } from '@/shared/simulation/types';

describe('runSimulationStep', () => {
  it('computes initial state for week 1 without previous state', () => {
    const input: SimulationInput = {
      mode: 'sandbox',
      crop: 'wheat',
      soil: 'loam',
      week: 1,
      location: { lat: 23.81, lng: 90.41 },
      decisions: [
        { type: 'irrigation', value: 50, week: 1 },
        { type: 'fertilizer', value: 25, week: 1 },
      ],
    };

    const result = runSimulationStep(input);

    expect(result.state.week).toBe(1);
    expect(result.state.targetYield).toBe(4.5);
    expect(result.state.yield).toBeGreaterThan(0);
    expect(result.state.costs.irrigation).toBe(2.5);
    expect(result.state.costs.fertilizer).toBe(10);
    expect(result.state.costs.total).toBe(12.5);
    expect(result.deltas).toEqual({});
  });

  it('computes deltas when previous state is provided', () => {
    const week1 = runSimulationStep({
      mode: 'sandbox',
      crop: 'rice',
      soil: 'clay',
      week: 1,
      location: null,
      decisions: [{ type: 'irrigation', value: 60, week: 1 }],
    });

    const week2 = runSimulationStep({
      mode: 'sandbox',
      crop: 'rice',
      soil: 'clay',
      week: 2,
      location: null,
      decisions: [{ type: 'irrigation', value: 80, week: 2 }],
      previous: week1.state,
    });

    expect(week2.state.week).toBe(2);
    expect(week2.state.yield).toBeGreaterThan(week1.state.yield);
    expect(week2.deltas.yield).toBeDefined();
    expect(week2.deltas.soilMoisture).toBeDefined();
  });

  it('applies drought stress penalty when irrigation is low', () => {
    const sandbox = runSimulationStep({
      mode: 'sandbox',
      crop: 'maize',
      soil: 'sandy',
      week: 3,
      location: null,
      decisions: [],
    });

    const drought = runSimulationStep({
      mode: 'drought',
      crop: 'maize',
      soil: 'sandy',
      week: 3,
      location: null,
      decisions: [],
    });

    expect(drought.state.yield).toBeLessThan(sandbox.state.yield);
  });

  it('clamps soil moisture between 5 and 60', () => {
    const dry = runSimulationStep({
      mode: 'drought',
      crop: 'wheat',
      soil: 'sandy',
      week: 1,
      location: null,
      decisions: [],
      previous: {
        week: 0,
        yield: 0,
        targetYield: 4.5,
        soilMoisture: 5,
        nitrogenLeached: 0,
        etGap: 25,
        costs: { irrigation: 0, fertilizer: 0, total: 0 },
        score: 0,
        notes: [],
      },
    });

    expect(dry.state.soilMoisture).toBe(5);

    const wet = runSimulationStep({
      mode: 'monsoon',
      crop: 'rice',
      soil: 'clay',
      week: 1,
      location: null,
      decisions: [{ type: 'irrigation', value: 500, week: 1 }],
      previous: {
        week: 0,
        yield: 0,
        targetYield: 5.2,
        soilMoisture: 58,
        nitrogenLeached: 0,
        etGap: 0,
        costs: { irrigation: 0, fertilizer: 0, total: 0 },
        score: 0,
        notes: [],
      },
    });

    expect(wet.state.soilMoisture).toBe(60);
  });
});
