// Registers the guide page's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own buttons share one set of rules.
import { App } from "./script.js";

/**
 * Describes the guide page's operations as actions the agent can call.
 *
 * The guide has one read and two writes. Both writes only change the visitor's shortlist
 * in this browser and can be undone, so none is irreversible.
 */
class SiteActions {
  /** Every place id in the guide. */
  static PLACE_IDS = App.PLACES.map((place) => place.id);

  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readGuideAction());
    actions.register(SiteActions.addToShortlistAction());
    actions.register(SiteActions.removeFromShortlistAction());
  }

  /**
   * Describe the read action that returns the whole guide and the shortlist.
   *
   * :return: The action definition.
   */
  static readGuideAction() {
    return {
      name: "get_guide_state",
      description: "Read the whole guide: every place (id, name, link, what it pays, whether an AI agent can enter or a human must, the cost to enter, sign-up and ID needs, proof it pays, what it needs, what Juniper found, and the date it was checked), the date the guide was checked, what the guide cannot do, and the visitor's shortlist with its version. Changes nothing. Call it before answering any question about the places, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readGuide,
    };
  }

  /**
   * Return a fresh copy of the guide and the shortlist.
   *
   * :return: The page state as plain JSON data.
   */
  static readGuide() {
    return App.page.getState();
  }

  /**
   * Describe the write that adds one place to the shortlist.
   *
   * :return: The action definition.
   */
  static addToShortlistAction() {
    return {
      name: "add_to_shortlist",
      description: "Call it only when the visitor asks, with a place id from website_get_guide_state. Adds one place to the visitor's shortlist on this page, kept in their browser. Returns the shortlist with its new version, or ok false with a reason. It signs up for nothing.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: SiteActions.PLACE_IDS,
            description: "Place id from website_get_guide_state.",
          },
        },
      },
      execute: SiteActions.addToShortlist,
    };
  }

  /**
   * Add a place through the page's own shortlist operation.
   *
   * :param args: The validated arguments with id.
   * :return: The updated shortlist, or a refusal.
   */
  static addToShortlist(args) {
    return App.page.addToShortlist(args.id);
  }

  /**
   * Describe the write that removes one place from the shortlist.
   *
   * :return: The action definition.
   */
  static removeFromShortlistAction() {
    return {
      name: "remove_from_shortlist",
      description: "Call it only when the visitor asks, with a place id from website_get_guide_state. Removes one place from the visitor's shortlist on this page. Returns the shortlist with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: SiteActions.PLACE_IDS,
            description: "Place id from website_get_guide_state.",
          },
        },
      },
      execute: SiteActions.removeFromShortlist,
    };
  }

  /**
   * Remove a place through the page's own shortlist operation.
   *
   * :param args: The validated arguments with id.
   * :return: The updated shortlist, or a refusal.
   */
  static removeFromShortlist(args) {
    return App.page.removeFromShortlist(args.id);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
