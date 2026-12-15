import fs from "fs";
import toml from "toml";
import { exitWithError } from "./process.js";
import { Response } from "express";
import { markdownToSanitizedHTML } from "../util/markdown.js";
import i18next from "i18next";

interface StaticPage {
  title: string;
  path: string;
  filename: string;
}

export interface GathioConfig {
  general: {
    domain: string;
    port: string;
    email: string;
    site_name: string;
    delete_after_days: number;
    is_federated: boolean;
    email_logo_url: string;
    show_kofi: boolean;
    hide_fediverse: boolean;
    hide_openstreetmap: boolean;
    show_public_event_list: boolean;
    max_comment_length: number;
    allow_comments_after_event_default: boolean;
    mail_service: "nodemailer" | "sendgrid" | "mailgun" | "none";
    creator_email_addresses: string[];
    redirect_to_instance?: string;
    footer_html?: string;
  };
  database: {
    mongodb_url: string;
  };
  nodemailer?: {
    smtp_url?: string;
    smtp_server: string;
    smtp_port: string;
    smtp_username: string;
    smtp_password: string;
  };
  sendgrid?: {
    api_key: string;
  };
  mailgun?: {
    api_key: string;
    api_url: string;
    domain: string;
  };
  static_pages?: StaticPage[];
}

interface FrontendConfig {
  domain: string;
  siteName: string;
  isFederated: boolean;
  emailLogoUrl: string;
  showKofi: boolean;
  hideFediverse: boolean;
  hideOpenStreetMap: boolean;
  showPublicEventList: boolean;
  showInstanceInformation: boolean;
  maxCommentLength: number;
  redirectToInstance: string | null;
  allowCommentsAfterEventDefault: boolean;
  staticPages?: StaticPage[];
  version: string;
  footerHtml: string | null;
  customFooter: boolean;
}

export const DEFAULT_MAX_COMMENT_LENGTH = 5000;

const defaultConfig: GathioConfig = {
  general: {
    domain: "localhost:3000",
    email: "contact@example.com",
    port: "3000",
    site_name: "gathio",
    is_federated: true,
    delete_after_days: 7,
    email_logo_url: "",
    show_public_event_list: false,
    show_kofi: false,
    hide_fediverse: false,
    hide_openstreetmap: false,
    max_comment_length: DEFAULT_MAX_COMMENT_LENGTH,
    allow_comments_after_event_default: true,
    mail_service: "none",
    creator_email_addresses: [],
    redirect_to_instance: "",
  },
  database: {
    mongodb_url: "mongodb://localhost:27017/gathio",
  },
};

export const frontendConfig = (res: Response): FrontendConfig => {
  const config = res.locals.config;
  const version = process.env.npm_package_version || "unknown";
  if (!config) {
    return {
      domain: defaultConfig.general.domain,
      siteName: defaultConfig.general.site_name,
      isFederated: defaultConfig.general.is_federated,
      emailLogoUrl: defaultConfig.general.email_logo_url,
      showPublicEventList: defaultConfig.general.show_public_event_list,
      showKofi: defaultConfig.general.show_kofi,
      hideFediverse: defaultConfig.general.hide_fediverse,
      hideOpenStreetMap: defaultConfig.general.hide_openstreetmap,
      showInstanceInformation: false,
      maxCommentLength: getMaxCommentLength(),
      redirectToInstance: null,
      allowCommentsAfterEventDefault:
        defaultConfig.general.allow_comments_after_event_default,
      staticPages: [],
      version,
      footerHtml: null,
      customFooter: false,
    };
  }
  const footerHtml = getFooterHtml(config, version);
  return {
    domain: config.general.domain,
    siteName: config.general.site_name,
    isFederated: !!config.general.is_federated,
    emailLogoUrl: config.general.email_logo_url,
    showPublicEventList: !!config.general.show_public_event_list,
    showKofi: !!config.general.show_kofi,
    // These only hide UI elements: federation itself is still controlled by
    // is_federated.
    hideFediverse: !!config.general.hide_fediverse,
    hideOpenStreetMap: !!config.general.hide_openstreetmap,
    showInstanceInformation: !!config.static_pages?.length,
    maxCommentLength: getMaxCommentLength(config),
    redirectToInstance: getRedirectToInstanceUrl(config),
    // True (on) unless explicitly switched off, to support backwards
    // compatibility for instances that don't have this entry in their
    // config file (because it was added later)
    allowCommentsAfterEventDefault:
      config.general.allow_comments_after_event_default !== false,
    staticPages: config.static_pages,
    version,
    footerHtml,
    customFooter: footerHtml !== null,
  };
};

// Custom HTML for the footer line which credits Gathio, or null to use the
// default (translated) one. An empty string means the line is hidden. The
// value comes from the instance admin, so it is rendered unescaped.
export const getFooterHtml = (
  config: Pick<GathioConfig, "general"> | null = null,
  version: string = process.env.npm_package_version || "unknown",
): string | null => {
  const value = config?.general.footer_html;
  if (typeof value !== "string") {
    return null;
  }
  return value
    .replace(/\{\{ ?version ?\}\}/g, () => version)
    .replace(/\{\{ ?siteName ?\}\}/g, () => config?.general.site_name ?? "");
};

export const getMaxCommentLength = (
  config: Pick<GathioConfig, "general"> | null = null,
): number => {
  const value = config?.general.max_comment_length;
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 1 ||
    !Number.isInteger(value)
  ) {
    return DEFAULT_MAX_COMMENT_LENGTH;
  }
  return value;
};

// The URL of another Gathio instance to send would-be event creators to, or
// null if this instance doesn't point anywhere. Trailing slashes are stripped
// because callers append paths to it, and a value which isn't an absolute
// http(s) URL is ignored rather than being written into a link.
export const getRedirectToInstanceUrl = (
  config: Pick<GathioConfig, "general"> | null = null,
): string | null => {
  const value = config?.general.redirect_to_instance;
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  const url = value.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(url)) {
    console.warn(
      `Ignoring redirect_to_instance "${value}": it must be an absolute http(s) URL.`,
    );
    return null;
  }
  return url;
};

interface InstanceRule {
  icon: string;
  text: string;
}

export const instanceRules = (): InstanceRule[] => {
  const config = getConfig();
  const rules = [];
  rules.push(
    config.general.show_public_event_list
      ? {
          text: i18next.t("config.instancerule.showpubliceventlist-true"),
          icon: "fas fa-eye",
        }
      : {
          text: i18next.t("config.instancerule.showpubliceventlist-false"),
          icon: "fas fa-eye-slash",
        },
  );
  rules.push(
    config.general.creator_email_addresses?.length
      ? {
          text: i18next.t("config.instancerule.creatoremail-true"),
          icon: "fas fa-user-check",
        }
      : {
          text: i18next.t("config.instancerule.creatoremail-false"),
          icon: "fas fa-users",
        },
  );
  rules.push(
    config.general.delete_after_days > 0
      ? {
          text: i18next.t("config.instancerule.deleteafterdays-true", {
            days: config.general.delete_after_days,
          }),
          icon: "far fa-calendar-times",
        }
      : {
          text: i18next.t("config.instancerule.deleteafterdays-false"),
          icon: "far fa-calendar-check",
        },
  );
  rules.push(
    config.general.is_federated
      ? {
          text: i18next.t("config.instancerule.isfederated-true"),
          icon: "fas fa-globe",
        }
      : {
          text: i18next.t("config.instancerule.isfederated-false"),
          icon: "fas fa-globe",
        },
  );
  return rules;
};

export const instanceDescription = (): string => {
  const config = getConfig();
  const defaultInstanceDescription = markdownToSanitizedHTML(
    i18next.t("config.defaultinstancedesc", "Welcome to this Gathio instance!"),
  );
  let instanceDescription = defaultInstanceDescription;
  const instancedescfile =
    "./static/instance-description-" + i18next.language + ".md";
  try {
    if (fs.existsSync(instancedescfile)) {
      const fileBody = fs.readFileSync(instancedescfile, "utf-8");
      instanceDescription = markdownToSanitizedHTML(fileBody);
    }
    // Replace {{siteName}} with the instance name
    instanceDescription = instanceDescription.replace(
      /\{\{ ?siteName ?\}\}/g,
      config?.general.site_name,
    );
    return instanceDescription;
  } catch (err) {
    console.log(err);
    return defaultInstanceDescription;
  }
};

const replaceEnvVars = (value: string): string =>
  value.replace(/\$\{(\w+)\}/g, (orig, match) => {
    if (match.startsWith("GATHIO_")) {
      const resolved = process.env[match];
      if (resolved === undefined) {
        console.warn(
          `Config references environment variable "${match}" which is not set. The literal string "${orig}" will be used instead.`,
        );
        return orig;
      }
      return resolved;
    }
    return orig;
  });

const processConfigEnv = <T>(obj: T): T => {
  if (typeof obj === "string") return replaceEnvVars(obj) as T;
  if (Array.isArray(obj)) return obj.map(processConfigEnv) as T;
  if (obj && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, processConfigEnv(v)]),
    ) as T;
  }
  return obj;
};

let _resolvedConfig: GathioConfig | null = null;
// Attempt to load our global config. Will stop the app if the config file
// cannot be read (there's no point trying to continue!)
export const getConfig = (): GathioConfig => {
  if (_resolvedConfig) {
    return _resolvedConfig;
  }

  if (!fs.existsSync("./config/config.toml")) {
    exitWithError(
      "Configuration file not found! Have you renamed './config/config.example.toml' to './config/config.toml'?",
    );
    return process.exit(1);
  }

  try {
    const rawConfig = toml.parse(
      fs.readFileSync("./config/config.toml", "utf-8"),
    ) as GathioConfig;
    const configWithEnvValues = processConfigEnv(rawConfig);
    const resolvedConfig = {
      ...defaultConfig,
      ...configWithEnvValues,
    };
    if (process.env.CYPRESS || process.env.CI) {
      resolvedConfig.general.mail_service = "none";
      console.log("Running in Cypress or CI, not initializing email service.");
    } else if (resolvedConfig.general.mail_service === "none") {
      console.warn(
        "You have not configured this Gathio instance to send emails! This means that event creators will not receive emails when their events are created, which means they may end up locked out of editing events. Consider setting up an email service.",
      );
    }
    _resolvedConfig = resolvedConfig;
    return resolvedConfig;
  } catch (e: unknown) {
    console.error(`Error parsing configuration:`, e);
    return process.exit(1);
  }
};

export default getConfig;
