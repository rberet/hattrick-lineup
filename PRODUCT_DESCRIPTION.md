# Hattrick Lineup - Match Rating Simulator & Lineup Builder

## Purpose

Hattrick Lineup is a specialized lineup builder and match rating simulator for the Hattrick online football manager game. It allows users to import player data from the game, build optimal lineups, configure tactical orders, and simulate match ratings to make informed decisions about team strategy.

## Key Features

- **Player Import**: Import player data via CHPP XML (official Hattrick API format) or CSV files.
- **Lineup Builder**: Drag-and-drop interface for positioning players in various formations.
- **Tactical Orders**: Configure player-specific modifiers (Offensive, Defensive, Towards Middle, Towards Wing).
- **Rating Calculation**: Real-time computation of team ratings for Midfield, Defense (left/center/right), and Attack (left/center/right) sectors.
- **Effective Skill Calculation**: Base skill adjusted by Form, Stamina, Loyalty, and other modifiers.
- **Match Predictor**: Compare team ratings to simulate match outcomes and probabilities.
- **Position Ratings**: Derived ratings for specific roles (e.g., Inner Midfielder Offensive, Central Defender Towards Wing).
- **Player Specialties**: Account for unique traits (Quick, Head, Technical, Powerful) affecting match events.
- **Persistent State**: Zustand store with local browser persistence for saving lineups across sessions.
- **Responsive UI**: Radix UI primitives with Tailwind CSS v4 and Framer Motion animations.

## Technology Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **State Management**: Zustand with localStorage persistence
- **Styling**: Tailwind CSS v4, Radix UI (shadcn/ui)
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **Build**: React Compiler for automated memoization
