import { Omniston } from "@ston-fi/omniston-sdk-react";
import { OMNISTON_WS_URL } from "../config/env";

export const omniston = new Omniston({
  apiUrl: OMNISTON_WS_URL,
});
