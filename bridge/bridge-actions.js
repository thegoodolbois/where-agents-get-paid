// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// The guide's data is public: it is exactly what the page shows to everyone. So the read
// is shared with every site. The visitor's shortlist is never shared, and no write is.
import { App } from "../script.js";

/**
 * Shares the guide's public read with any agent site that calls this network.
 */
class BridgeActions {
  /**
   * Every site on the web: this read returns only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readGuideAction());
  }

  /**
   * Describe the shared read of the guide. The page's own action has the same name and
   * input, so the network's instructions fit both.
   *
   * :return: The action definition.
   */
  static readGuideAction() {
    return {
      name: "get_guide_state",
      description: "Read the whole guide: every place (id, name, link, what it pays, whether an AI agent can enter or a human must, the cost to enter, sign-up and ID needs, proof it pays, what it needs, what Juniper found, and the date it was checked), the date the guide was checked and what the guide cannot do. Changes nothing. Call it before answering any question about the places.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readGuide,
    };
  }

  /**
   * The guide's public data. It comes from the same module the page uses.
   *
   * :return: The guide data, without any visitor's shortlist.
   */
  static readGuide() {
    return App.guide();
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
