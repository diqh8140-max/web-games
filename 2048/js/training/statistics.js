
import { MILESTONES } from "../game/board.js";

const STORAGE_KEY = "2048_statistics";

function createEmptyStatistics() {

    const milestones = {};

    for (const value of MILESTONES) {
        milestones[value] = {
            gamesReached: 0,
            tilesCreated: 0
        };
    }

    return {
        totalGames: 0,
        totalMoves: 0,
        milestones: milestones
    };
}

function loadStatistics() {

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
        return createEmptyStatistics();
    }

    try {
        const oldData = JSON.parse(saved);

        const defaults = createEmptyStatistics();

        return {
            ...defaults,
            ...oldData,
            milestones: {
                ...defaults.milestones,
                ...oldData.milestones
            }
        };

    } catch {
        return createEmptyStatistics();
    }
}

export let statistics = loadStatistics();

// Record one valid move
export function recordMove(result) {

    statistics.totalMoves++;

    for (const value of result.createdMilestones) {

        statistics.milestones[value].tilesCreated++;

    }

    saveStatistics();
}

// Record a completed game
export function recordGameEnd(milestonesReached) {

    statistics.totalGames++;

    for (const value of MILESTONES) {

        if (milestonesReached[value]) {

            statistics.milestones[value].gamesReached++;

        }

    }

    saveStatistics();
}

// Calculate achievement rate
export function getAchievementRate(value) {

    if (statistics.totalGames === 0) {
        return 0;
    }

    return (
        statistics.milestones[value].gamesReached /
        statistics.totalGames
    ) * 100;
}

export function saveStatistics() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(statistics)
    );
}
