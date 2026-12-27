/**
 * Reserved containers (format §9) as a micromark document construct, like a block quote. All
 * lines go to one flow tokenizer, so nested containers parse their content once (017 research §1).
 */
import type {
  Code,
  ContainerState,
  Effects,
  Extension,
  State,
  TokenizeContext,
} from "micromark-util-types";
import { findCloseColons, parseContainerFence } from "./parse-container-fence.ts";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    tavolaContainer: "tavolaContainer";
    tavolaContainerFence: "tavolaContainerFence";
    tavolaContainerRaw: "tavolaContainerRaw";
  }
}

const COLON = 58;
const SPACE = 32;
const LINE = /[^\n\r]*/y;

/**
 * The state of one open container: its colon count, its start, whether a fence closed it, and
 * whether it is past the depth limit, so that its lines stay raw.
 */
interface Open {
  colons: number;
  at: number;
  closed: boolean;
  raw: boolean;
}

function isLineEnd(code: Code): boolean {
  return code === null || code < -2;
}

/**
 * The container extension for one body text, whose offsets micromark points use. A container past
 * `depthLimit` keeps each of its lines as one raw token, so no deeper construct parses. The depth
 * cut then turns it into its source text and reports it (FR-011).
 */
export function buildReservedContainerSyntax(text: string, depthLimit: number): Extension {
  const states = new WeakMap<ContainerState, Open>();
  const openAt = new Set<number>();

  /** The rest of the line from a body offset, without its line end. */
  function lineFrom(offset: number): string {
    LINE.lastIndex = offset;
    return LINE.exec(text)?.[0] ?? "";
  }

  function tokenizeOpen(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
    return (code) => {
      const at = this.now().offset;
      const fence = code === COLON ? parseContainerFence(lineFrom(at)) : undefined;
      if (fence === undefined) return nok(code);
      if (this.containerState !== undefined) {
        // A `check` and an `attempt` both read the same opener, so it counts once.
        const depth = openAt.size - (openAt.has(at) ? 1 : 0);
        const raw = depth >= depthLimit;
        states.set(this.containerState, { colons: fence.colons, at, closed: false, raw });
      }
      openAt.add(at);
      effects.enter("tavolaContainer");
      effects.enter("tavolaContainerFence");
      return consumeLine(code);
    };

    function consumeLine(code: Code): State | undefined {
      if (isLineEnd(code)) {
        effects.exit("tavolaContainerFence");
        return ok(code);
      }
      effects.consume(code);
      return consumeLine;
    }
  }

  function tokenizeContinue(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
    const open = this.containerState === undefined ? undefined : states.get(this.containerState);
    return (code) => {
      if (open === undefined || open.closed) return nok(code);
      // Most lines cannot close: test the text before any micromark attempt (017 research §1).
      const colons =
        code === COLON || code === SPACE ? findCloseColons(lineFrom(this.now().offset)) : undefined;
      if (colons === undefined || colons < open.colons) {
        if (!open.raw || isLineEnd(code)) return ok(code);
        effects.enter("tavolaContainerRaw");
        return consumeRaw(code);
      }
      open.closed = true;
      // micromark then closes the flow and each deeper container before the fence. The field
      // name is micromark's own.
      // oxlint-disable-next-line no-underscore-dangle
      if (this.containerState !== undefined) this.containerState._closeFlow = true;
      effects.enter("tavolaContainerFence");
      return consumeLine(code);
    };

    function consumeLine(code: Code): State | undefined {
      if (isLineEnd(code)) {
        effects.exit("tavolaContainerFence");
        return ok(code);
      }
      effects.consume(code);
      return consumeLine;
    }

    function consumeRaw(code: Code): State | undefined {
      if (isLineEnd(code)) {
        effects.exit("tavolaContainerRaw");
        return ok(code);
      }
      effects.consume(code);
      return consumeRaw;
    }
  }

  function exitContainer(this: TokenizeContext, effects: Effects): undefined {
    const open = this.containerState === undefined ? undefined : states.get(this.containerState);
    if (open !== undefined) openAt.delete(open.at);
    effects.exit("tavolaContainer");
  }

  return {
    document: {
      [COLON]: {
        name: "tavolaContainer",
        tokenize: tokenizeOpen,
        continuation: { tokenize: tokenizeContinue },
        exit: exitContainer,
      },
    },
  };
}
