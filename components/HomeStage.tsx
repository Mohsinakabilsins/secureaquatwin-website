"use client";
import { StoryStage } from "./story/StoryStage";
export const HomeStage = () => <StoryStage onReady={(ok) => { document.documentElement.dataset.stage = ok ? "on" : "off"; }} />;
