import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000",
    // Scroll elements to the middle of the viewport before acting on them,
    // not the top, where the event page's sticky RSVP bar would cover them
    scrollBehavior: "center",
    setupNodeEvents(/*on, config*/) {
      // implement node event listeners here
    },
  },
});
