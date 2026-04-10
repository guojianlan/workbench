import { contextBridge } from "electron";
import { desktopBridge } from "./bridge";

contextBridge.exposeInMainWorld("workbench", desktopBridge);
