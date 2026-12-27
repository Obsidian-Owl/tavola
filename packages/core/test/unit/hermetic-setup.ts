/**
 * The hermetic test setup of engineering §5.1: a test that opens a socket or calls `fetch` fails.
 */
import net from "node:net";

function refuseNetwork(): never {
  throw new Error("Hermetic test: a test must not open a socket or call fetch (engineering §5.1).");
}

net.Socket.prototype.connect = refuseNetwork;
globalThis.fetch = refuseNetwork;
