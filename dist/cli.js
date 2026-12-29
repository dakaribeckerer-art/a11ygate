#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/commander/lib/error.js
var require_error = __commonJS({
  "node_modules/commander/lib/error.js"(exports) {
    "use strict";
    var CommanderError2 = class extends Error {
      /**
       * Constructs the CommanderError class
       * @param {number} exitCode suggested exit code which could be used with process.exit
       * @param {string} code an id string representing the error
       * @param {string} message human-readable description of the error
       */
      constructor(exitCode, code, message) {
        super(message);
        Error.captureStackTrace(this, this.constructor);
        this.name = this.constructor.name;
        this.code = code;
        this.exitCode = exitCode;
        this.nestedError = void 0;
      }
    };
    var InvalidArgumentError2 = class extends CommanderError2 {
      /**
       * Constructs the InvalidArgumentError class
       * @param {string} [message] explanation of why argument is invalid
       */
      constructor(message) {
        super(1, "commander.invalidArgument", message);
        Error.captureStackTrace(this, this.constructor);
        this.name = this.constructor.name;
      }
    };
    exports.CommanderError = CommanderError2;
    exports.InvalidArgumentError = InvalidArgumentError2;
  }
});

// node_modules/commander/lib/argument.js
var require_argument = __commonJS({
  "node_modules/commander/lib/argument.js"(exports) {
    "use strict";
    var { InvalidArgumentError: InvalidArgumentError2 } = require_error();
    var Argument2 = class {
      /**
       * Initialize a new command argument with the given name and description.
       * The default is that the argument is required, and you can explicitly
       * indicate this with <> around the name. Put [] around the name for an optional argument.
       *
       * @param {string} name
       * @param {string} [description]
       */
      constructor(name, description) {
        this.description = description || "";
        this.variadic = false;
        this.parseArg = void 0;
        this.defaultValue = void 0;
        this.defaultValueDescription = void 0;
        this.argChoices = void 0;
        switch (name[0]) {
          case "<":
            this.required = true;
            this._name = name.slice(1, -1);
            break;
          case "[":
            this.required = false;
            this._name = name.slice(1, -1);
            break;
          default:
            this.required = true;
            this._name = name;
            break;
        }
        if (this._name.length > 3 && this._name.slice(-3) === "...") {
          this.variadic = true;
          this._name = this._name.slice(0, -3);
        }
      }
      /**
       * Return argument name.
       *
       * @return {string}
       */
      name() {
        return this._name;
      }
      /**
       * @package
       */
      _concatValue(value, previous) {
        if (previous === this.defaultValue || !Array.isArray(previous)) {
          return [value];
        }
        return previous.concat(value);
      }
      /**
       * Set the default value, and optionally supply the description to be displayed in the help.
       *
       * @param {*} value
       * @param {string} [description]
       * @return {Argument}
       */
      default(value, description) {
        this.defaultValue = value;
        this.defaultValueDescription = description;
        return this;
      }
      /**
       * Set the custom handler for processing CLI command arguments into argument values.
       *
       * @param {Function} [fn]
       * @return {Argument}
       */
      argParser(fn) {
        this.parseArg = fn;
        return this;
      }
      /**
       * Only allow argument value to be one of choices.
       *
       * @param {string[]} values
       * @return {Argument}
       */
      choices(values) {
        this.argChoices = values.slice();
        this.parseArg = (arg, previous) => {
          if (!this.argChoices.includes(arg)) {
            throw new InvalidArgumentError2(
              `Allowed choices are ${this.argChoices.join(", ")}.`
            );
          }
          if (this.variadic) {
            return this._concatValue(arg, previous);
          }
          return arg;
        };
        return this;
      }
      /**
       * Make argument required.
       *
       * @returns {Argument}
       */
      argRequired() {
        this.required = true;
        return this;
      }
      /**
       * Make argument optional.
       *
       * @returns {Argument}
       */
      argOptional() {
        this.required = false;
        return this;
      }
    };
    function humanReadableArgName(arg) {
      const nameOutput = arg.name() + (arg.variadic === true ? "..." : "");
      return arg.required ? "<" + nameOutput + ">" : "[" + nameOutput + "]";
    }
    exports.Argument = Argument2;
    exports.humanReadableArgName = humanReadableArgName;
  }
});

// node_modules/commander/lib/help.js
var require_help = __commonJS({
  "node_modules/commander/lib/help.js"(exports) {
    "use strict";
    var { humanReadableArgName } = require_argument();
    var Help2 = class {
      constructor() {
        this.helpWidth = void 0;
        this.minWidthToWrap = 40;
        this.sortSubcommands = false;
        this.sortOptions = false;
        this.showGlobalOptions = false;
      }
      /**
       * prepareContext is called by Commander after applying overrides from `Command.configureHelp()`
       * and just before calling `formatHelp()`.
       *
       * Commander just uses the helpWidth and the rest is provided for optional use by more complex subclasses.
       *
       * @param {{ error?: boolean, helpWidth?: number, outputHasColors?: boolean }} contextOptions
       */
      prepareContext(contextOptions) {
        this.helpWidth = this.helpWidth ?? contextOptions.helpWidth ?? 80;
      }
      /**
       * Get an array of the visible subcommands. Includes a placeholder for the implicit help command, if there is one.
       *
       * @param {Command} cmd
       * @returns {Command[]}
       */
      visibleCommands(cmd) {
        const visibleCommands = cmd.commands.filter((cmd2) => !cmd2._hidden);
        const helpCommand = cmd._getHelpCommand();
        if (helpCommand && !helpCommand._hidden) {
          visibleCommands.push(helpCommand);
        }
        if (this.sortSubcommands) {
          visibleCommands.sort((a, b) => {
            return a.name().localeCompare(b.name());
          });
        }
        return visibleCommands;
      }
      /**
       * Compare options for sort.
       *
       * @param {Option} a
       * @param {Option} b
       * @returns {number}
       */
      compareOptions(a, b) {
        const getSortKey = (option) => {
          return option.short ? option.short.replace(/^-/, "") : option.long.replace(/^--/, "");
        };
        return getSortKey(a).localeCompare(getSortKey(b));
      }
      /**
       * Get an array of the visible options. Includes a placeholder for the implicit help option, if there is one.
       *
       * @param {Command} cmd
       * @returns {Option[]}
       */
      visibleOptions(cmd) {
        const visibleOptions = cmd.options.filter((option) => !option.hidden);
        const helpOption = cmd._getHelpOption();
        if (helpOption && !helpOption.hidden) {
          const removeShort = helpOption.short && cmd._findOption(helpOption.short);
          const removeLong = helpOption.long && cmd._findOption(helpOption.long);
          if (!removeShort && !removeLong) {
            visibleOptions.push(helpOption);
          } else if (helpOption.long && !removeLong) {
            visibleOptions.push(
              cmd.createOption(helpOption.long, helpOption.description)
            );
          } else if (helpOption.short && !removeShort) {
            visibleOptions.push(
              cmd.createOption(helpOption.short, helpOption.description)
            );
          }
        }
        if (this.sortOptions) {
          visibleOptions.sort(this.compareOptions);
        }
        return visibleOptions;
      }
      /**
       * Get an array of the visible global options. (Not including help.)
       *
       * @param {Command} cmd
       * @returns {Option[]}
       */
      visibleGlobalOptions(cmd) {
        if (!this.showGlobalOptions) return [];
        const globalOptions = [];
        for (let ancestorCmd = cmd.parent; ancestorCmd; ancestorCmd = ancestorCmd.parent) {
          const visibleOptions = ancestorCmd.options.filter(
            (option) => !option.hidden
          );
          globalOptions.push(...visibleOptions);
        }
        if (this.sortOptions) {
          globalOptions.sort(this.compareOptions);
        }
        return globalOptions;
      }
      /**
       * Get an array of the arguments if any have a description.
       *
       * @param {Command} cmd
       * @returns {Argument[]}
       */
      visibleArguments(cmd) {
        if (cmd._argsDescription) {
          cmd.registeredArguments.forEach((argument) => {
            argument.description = argument.description || cmd._argsDescription[argument.name()] || "";
          });
        }
        if (cmd.registeredArguments.find((argument) => argument.description)) {
          return cmd.registeredArguments;
        }
        return [];
      }
      /**
       * Get the command term to show in the list of subcommands.
       *
       * @param {Command} cmd
       * @returns {string}
       */
      subcommandTerm(cmd) {
        const args = cmd.registeredArguments.map((arg) => humanReadableArgName(arg)).join(" ");
        return cmd._name + (cmd._aliases[0] ? "|" + cmd._aliases[0] : "") + (cmd.options.length ? " [options]" : "") + // simplistic check for non-help option
        (args ? " " + args : "");
      }
      /**
       * Get the option term to show in the list of options.
       *
       * @param {Option} option
       * @returns {string}
       */
      optionTerm(option) {
        return option.flags;
      }
      /**
       * Get the argument term to show in the list of arguments.
       *
       * @param {Argument} argument
       * @returns {string}
       */
      argumentTerm(argument) {
        return argument.name();
      }
      /**
       * Get the longest command term length.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {number}
       */
      longestSubcommandTermLength(cmd, helper) {
        return helper.visibleCommands(cmd).reduce((max, command) => {
          return Math.max(
            max,
            this.displayWidth(
              helper.styleSubcommandTerm(helper.subcommandTerm(command))
            )
          );
        }, 0);
      }
      /**
       * Get the longest option term length.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {number}
       */
      longestOptionTermLength(cmd, helper) {
        return helper.visibleOptions(cmd).reduce((max, option) => {
          return Math.max(
            max,
            this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option)))
          );
        }, 0);
      }
      /**
       * Get the longest global option term length.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {number}
       */
      longestGlobalOptionTermLength(cmd, helper) {
        return helper.visibleGlobalOptions(cmd).reduce((max, option) => {
          return Math.max(
            max,
            this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option)))
          );
        }, 0);
      }
      /**
       * Get the longest argument term length.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {number}
       */
      longestArgumentTermLength(cmd, helper) {
        return helper.visibleArguments(cmd).reduce((max, argument) => {
          return Math.max(
            max,
            this.displayWidth(
              helper.styleArgumentTerm(helper.argumentTerm(argument))
            )
          );
        }, 0);
      }
      /**
       * Get the command usage to be displayed at the top of the built-in help.
       *
       * @param {Command} cmd
       * @returns {string}
       */
      commandUsage(cmd) {
        let cmdName = cmd._name;
        if (cmd._aliases[0]) {
          cmdName = cmdName + "|" + cmd._aliases[0];
        }
        let ancestorCmdNames = "";
        for (let ancestorCmd = cmd.parent; ancestorCmd; ancestorCmd = ancestorCmd.parent) {
          ancestorCmdNames = ancestorCmd.name() + " " + ancestorCmdNames;
        }
        return ancestorCmdNames + cmdName + " " + cmd.usage();
      }
      /**
       * Get the description for the command.
       *
       * @param {Command} cmd
       * @returns {string}
       */
      commandDescription(cmd) {
        return cmd.description();
      }
      /**
       * Get the subcommand summary to show in the list of subcommands.
       * (Fallback to description for backwards compatibility.)
       *
       * @param {Command} cmd
       * @returns {string}
       */
      subcommandDescription(cmd) {
        return cmd.summary() || cmd.description();
      }
      /**
       * Get the option description to show in the list of options.
       *
       * @param {Option} option
       * @return {string}
       */
      optionDescription(option) {
        const extraInfo = [];
        if (option.argChoices) {
          extraInfo.push(
            // use stringify to match the display of the default value
            `choices: ${option.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`
          );
        }
        if (option.defaultValue !== void 0) {
          const showDefault = option.required || option.optional || option.isBoolean() && typeof option.defaultValue === "boolean";
          if (showDefault) {
            extraInfo.push(
              `default: ${option.defaultValueDescription || JSON.stringify(option.defaultValue)}`
            );
          }
        }
        if (option.presetArg !== void 0 && option.optional) {
          extraInfo.push(`preset: ${JSON.stringify(option.presetArg)}`);
        }
        if (option.envVar !== void 0) {
          extraInfo.push(`env: ${option.envVar}`);
        }
        if (extraInfo.length > 0) {
          return `${option.description} (${extraInfo.join(", ")})`;
        }
        return option.description;
      }
      /**
       * Get the argument description to show in the list of arguments.
       *
       * @param {Argument} argument
       * @return {string}
       */
      argumentDescription(argument) {
        const extraInfo = [];
        if (argument.argChoices) {
          extraInfo.push(
            // use stringify to match the display of the default value
            `choices: ${argument.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`
          );
        }
        if (argument.defaultValue !== void 0) {
          extraInfo.push(
            `default: ${argument.defaultValueDescription || JSON.stringify(argument.defaultValue)}`
          );
        }
        if (extraInfo.length > 0) {
          const extraDescription = `(${extraInfo.join(", ")})`;
          if (argument.description) {
            return `${argument.description} ${extraDescription}`;
          }
          return extraDescription;
        }
        return argument.description;
      }
      /**
       * Generate the built-in help text.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {string}
       */
      formatHelp(cmd, helper) {
        const termWidth = helper.padWidth(cmd, helper);
        const helpWidth = helper.helpWidth ?? 80;
        function callFormatItem(term, description) {
          return helper.formatItem(term, termWidth, description, helper);
        }
        let output = [
          `${helper.styleTitle("Usage:")} ${helper.styleUsage(helper.commandUsage(cmd))}`,
          ""
        ];
        const commandDescription = helper.commandDescription(cmd);
        if (commandDescription.length > 0) {
          output = output.concat([
            helper.boxWrap(
              helper.styleCommandDescription(commandDescription),
              helpWidth
            ),
            ""
          ]);
        }
        const argumentList = helper.visibleArguments(cmd).map((argument) => {
          return callFormatItem(
            helper.styleArgumentTerm(helper.argumentTerm(argument)),
            helper.styleArgumentDescription(helper.argumentDescription(argument))
          );
        });
        if (argumentList.length > 0) {
          output = output.concat([
            helper.styleTitle("Arguments:"),
            ...argumentList,
            ""
          ]);
        }
        const optionList = helper.visibleOptions(cmd).map((option) => {
          return callFormatItem(
            helper.styleOptionTerm(helper.optionTerm(option)),
            helper.styleOptionDescription(helper.optionDescription(option))
          );
        });
        if (optionList.length > 0) {
          output = output.concat([
            helper.styleTitle("Options:"),
            ...optionList,
            ""
          ]);
        }
        if (helper.showGlobalOptions) {
          const globalOptionList = helper.visibleGlobalOptions(cmd).map((option) => {
            return callFormatItem(
              helper.styleOptionTerm(helper.optionTerm(option)),
              helper.styleOptionDescription(helper.optionDescription(option))
            );
          });
          if (globalOptionList.length > 0) {
            output = output.concat([
              helper.styleTitle("Global Options:"),
              ...globalOptionList,
              ""
            ]);
          }
        }
        const commandList = helper.visibleCommands(cmd).map((cmd2) => {
          return callFormatItem(
            helper.styleSubcommandTerm(helper.subcommandTerm(cmd2)),
            helper.styleSubcommandDescription(helper.subcommandDescription(cmd2))
          );
        });
        if (commandList.length > 0) {
          output = output.concat([
            helper.styleTitle("Commands:"),
            ...commandList,
            ""
          ]);
        }
        return output.join("\n");
      }
      /**
       * Return display width of string, ignoring ANSI escape sequences. Used in padding and wrapping calculations.
       *
       * @param {string} str
       * @returns {number}
       */
      displayWidth(str) {
        return stripColor(str).length;
      }
      /**
       * Style the title for displaying in the help. Called with 'Usage:', 'Options:', etc.
       *
       * @param {string} str
       * @returns {string}
       */
      styleTitle(str) {
        return str;
      }
      styleUsage(str) {
        return str.split(" ").map((word) => {
          if (word === "[options]") return this.styleOptionText(word);
          if (word === "[command]") return this.styleSubcommandText(word);
          if (word[0] === "[" || word[0] === "<")
            return this.styleArgumentText(word);
          return this.styleCommandText(word);
        }).join(" ");
      }
      styleCommandDescription(str) {
        return this.styleDescriptionText(str);
      }
      styleOptionDescription(str) {
        return this.styleDescriptionText(str);
      }
      styleSubcommandDescription(str) {
        return this.styleDescriptionText(str);
      }
      styleArgumentDescription(str) {
        return this.styleDescriptionText(str);
      }
      styleDescriptionText(str) {
        return str;
      }
      styleOptionTerm(str) {
        return this.styleOptionText(str);
      }
      styleSubcommandTerm(str) {
        return str.split(" ").map((word) => {
          if (word === "[options]") return this.styleOptionText(word);
          if (word[0] === "[" || word[0] === "<")
            return this.styleArgumentText(word);
          return this.styleSubcommandText(word);
        }).join(" ");
      }
      styleArgumentTerm(str) {
        return this.styleArgumentText(str);
      }
      styleOptionText(str) {
        return str;
      }
      styleArgumentText(str) {
        return str;
      }
      styleSubcommandText(str) {
        return str;
      }
      styleCommandText(str) {
        return str;
      }
      /**
       * Calculate the pad width from the maximum term length.
       *
       * @param {Command} cmd
       * @param {Help} helper
       * @returns {number}
       */
      padWidth(cmd, helper) {
        return Math.max(
          helper.longestOptionTermLength(cmd, helper),
          helper.longestGlobalOptionTermLength(cmd, helper),
          helper.longestSubcommandTermLength(cmd, helper),
          helper.longestArgumentTermLength(cmd, helper)
        );
      }
      /**
       * Detect manually wrapped and indented strings by checking for line break followed by whitespace.
       *
       * @param {string} str
       * @returns {boolean}
       */
      preformatted(str) {
        return /\n[^\S\r\n]/.test(str);
      }
      /**
       * Format the "item", which consists of a term and description. Pad the term and wrap the description, indenting the following lines.
       *
       * So "TTT", 5, "DDD DDDD DD DDD" might be formatted for this.helpWidth=17 like so:
       *   TTT  DDD DDDD
       *        DD DDD
       *
       * @param {string} term
       * @param {number} termWidth
       * @param {string} description
       * @param {Help} helper
       * @returns {string}
       */
      formatItem(term, termWidth, description, helper) {
        const itemIndent = 2;
        const itemIndentStr = " ".repeat(itemIndent);
        if (!description) return itemIndentStr + term;
        const paddedTerm = term.padEnd(
          termWidth + term.length - helper.displayWidth(term)
        );
        const spacerWidth = 2;
        const helpWidth = this.helpWidth ?? 80;
        const remainingWidth = helpWidth - termWidth - spacerWidth - itemIndent;
        let formattedDescription;
        if (remainingWidth < this.minWidthToWrap || helper.preformatted(description)) {
          formattedDescription = description;
        } else {
          const wrappedDescription = helper.boxWrap(description, remainingWidth);
          formattedDescription = wrappedDescription.replace(
            /\n/g,
            "\n" + " ".repeat(termWidth + spacerWidth)
          );
        }
        return itemIndentStr + paddedTerm + " ".repeat(spacerWidth) + formattedDescription.replace(/\n/g, `
${itemIndentStr}`);
      }
      /**
       * Wrap a string at whitespace, preserving existing line breaks.
       * Wrapping is skipped if the width is less than `minWidthToWrap`.
       *
       * @param {string} str
       * @param {number} width
       * @returns {string}
       */
      boxWrap(str, width) {
        if (width < this.minWidthToWrap) return str;
        const rawLines = str.split(/\r\n|\n/);
        const chunkPattern = /[\s]*[^\s]+/g;
        const wrappedLines = [];
        rawLines.forEach((line) => {
          const chunks = line.match(chunkPattern);
          if (chunks === null) {
            wrappedLines.push("");
            return;
          }
          let sumChunks = [chunks.shift()];
          let sumWidth = this.displayWidth(sumChunks[0]);
          chunks.forEach((chunk) => {
            const visibleWidth = this.displayWidth(chunk);
            if (sumWidth + visibleWidth <= width) {
              sumChunks.push(chunk);
              sumWidth += visibleWidth;
              return;
            }
            wrappedLines.push(sumChunks.join(""));
            const nextChunk = chunk.trimStart();
            sumChunks = [nextChunk];
            sumWidth = this.displayWidth(nextChunk);
          });
          wrappedLines.push(sumChunks.join(""));
        });
        return wrappedLines.join("\n");
      }
    };
    function stripColor(str) {
      const sgrPattern = /\x1b\[\d*(;\d*)*m/g;
      return str.replace(sgrPattern, "");
    }
    exports.Help = Help2;
    exports.stripColor = stripColor;
  }
});

// node_modules/commander/lib/option.js
var require_option = __commonJS({
  "node_modules/commander/lib/option.js"(exports) {
    "use strict";
    var { InvalidArgumentError: InvalidArgumentError2 } = require_error();
    var Option2 = class {
      /**
       * Initialize a new `Option` with the given `flags` and `description`.
       *
       * @param {string} flags
       * @param {string} [description]
       */
      constructor(flags, description) {
        this.flags = flags;
        this.description = description || "";
        this.required = flags.includes("<");
        this.optional = flags.includes("[");
        this.variadic = /\w\.\.\.[>\]]$/.test(flags);
        this.mandatory = false;
        const optionFlags = splitOptionFlags(flags);
        this.short = optionFlags.shortFlag;
        this.long = optionFlags.longFlag;
        this.negate = false;
        if (this.long) {
          this.negate = this.long.startsWith("--no-");
        }
        this.defaultValue = void 0;
        this.defaultValueDescription = void 0;
        this.presetArg = void 0;
        this.envVar = void 0;
        this.parseArg = void 0;
        this.hidden = false;
        this.argChoices = void 0;
        this.conflictsWith = [];
        this.implied = void 0;
      }
      /**
       * Set the default value, and optionally supply the description to be displayed in the help.
       *
       * @param {*} value
       * @param {string} [description]
       * @return {Option}
       */
      default(value, description) {
        this.defaultValue = value;
        this.defaultValueDescription = description;
        return this;
      }
      /**
       * Preset to use when option used without option-argument, especially optional but also boolean and negated.
       * The custom processing (parseArg) is called.
       *
       * @example
       * new Option('--color').default('GREYSCALE').preset('RGB');
       * new Option('--donate [amount]').preset('20').argParser(parseFloat);
       *
       * @param {*} arg
       * @return {Option}
       */
      preset(arg) {
        this.presetArg = arg;
        return this;
      }
      /**
       * Add option name(s) that conflict with this option.
       * An error will be displayed if conflicting options are found during parsing.
       *
       * @example
       * new Option('--rgb').conflicts('cmyk');
       * new Option('--js').conflicts(['ts', 'jsx']);
       *
       * @param {(string | string[])} names
       * @return {Option}
       */
      conflicts(names) {
        this.conflictsWith = this.conflictsWith.concat(names);
        return this;
      }
      /**
       * Specify implied option values for when this option is set and the implied options are not.
       *
       * The custom processing (parseArg) is not called on the implied values.
       *
       * @example
       * program
       *   .addOption(new Option('--log', 'write logging information to file'))
       *   .addOption(new Option('--trace', 'log extra details').implies({ log: 'trace.txt' }));
       *
       * @param {object} impliedOptionValues
       * @return {Option}
       */
      implies(impliedOptionValues) {
        let newImplied = impliedOptionValues;
        if (typeof impliedOptionValues === "string") {
          newImplied = { [impliedOptionValues]: true };
        }
        this.implied = Object.assign(this.implied || {}, newImplied);
        return this;
      }
      /**
       * Set environment variable to check for option value.
       *
       * An environment variable is only used if when processed the current option value is
       * undefined, or the source of the current value is 'default' or 'config' or 'env'.
       *
       * @param {string} name
       * @return {Option}
       */
      env(name) {
        this.envVar = name;
        return this;
      }
      /**
       * Set the custom handler for processing CLI option arguments into option values.
       *
       * @param {Function} [fn]
       * @return {Option}
       */
      argParser(fn) {
        this.parseArg = fn;
        return this;
      }
      /**
       * Whether the option is mandatory and must have a value after parsing.
       *
       * @param {boolean} [mandatory=true]
       * @return {Option}
       */
      makeOptionMandatory(mandatory = true) {
        this.mandatory = !!mandatory;
        return this;
      }
      /**
       * Hide option in help.
       *
       * @param {boolean} [hide=true]
       * @return {Option}
       */
      hideHelp(hide = true) {
        this.hidden = !!hide;
        return this;
      }
      /**
       * @package
       */
      _concatValue(value, previous) {
        if (previous === this.defaultValue || !Array.isArray(previous)) {
          return [value];
        }
        return previous.concat(value);
      }
      /**
       * Only allow option value to be one of choices.
       *
       * @param {string[]} values
       * @return {Option}
       */
      choices(values) {
        this.argChoices = values.slice();
        this.parseArg = (arg, previous) => {
          if (!this.argChoices.includes(arg)) {
            throw new InvalidArgumentError2(
              `Allowed choices are ${this.argChoices.join(", ")}.`
            );
          }
          if (this.variadic) {
            return this._concatValue(arg, previous);
          }
          return arg;
        };
        return this;
      }
      /**
       * Return option name.
       *
       * @return {string}
       */
      name() {
        if (this.long) {
          return this.long.replace(/^--/, "");
        }
        return this.short.replace(/^-/, "");
      }
      /**
       * Return option name, in a camelcase format that can be used
       * as an object attribute key.
       *
       * @return {string}
       */
      attributeName() {
        if (this.negate) {
          return camelcase(this.name().replace(/^no-/, ""));
        }
        return camelcase(this.name());
      }
      /**
       * Check if `arg` matches the short or long flag.
       *
       * @param {string} arg
       * @return {boolean}
       * @package
       */
      is(arg) {
        return this.short === arg || this.long === arg;
      }
      /**
       * Return whether a boolean option.
       *
       * Options are one of boolean, negated, required argument, or optional argument.
       *
       * @return {boolean}
       * @package
       */
      isBoolean() {
        return !this.required && !this.optional && !this.negate;
      }
    };
    var DualOptions = class {
      /**
       * @param {Option[]} options
       */
      constructor(options) {
        this.positiveOptions = /* @__PURE__ */ new Map();
        this.negativeOptions = /* @__PURE__ */ new Map();
        this.dualOptions = /* @__PURE__ */ new Set();
        options.forEach((option) => {
          if (option.negate) {
            this.negativeOptions.set(option.attributeName(), option);
          } else {
            this.positiveOptions.set(option.attributeName(), option);
          }
        });
        this.negativeOptions.forEach((value, key) => {
          if (this.positiveOptions.has(key)) {
            this.dualOptions.add(key);
          }
        });
      }
      /**
       * Did the value come from the option, and not from possible matching dual option?
       *
       * @param {*} value
       * @param {Option} option
       * @returns {boolean}
       */
      valueFromOption(value, option) {
        const optionKey = option.attributeName();
        if (!this.dualOptions.has(optionKey)) return true;
        const preset = this.negativeOptions.get(optionKey).presetArg;
        const negativeValue = preset !== void 0 ? preset : false;
        return option.negate === (negativeValue === value);
      }
    };
    function camelcase(str) {
      return str.split("-").reduce((str2, word) => {
        return str2 + word[0].toUpperCase() + word.slice(1);
      });
    }
    function splitOptionFlags(flags) {
      let shortFlag;
      let longFlag;
      const shortFlagExp = /^-[^-]$/;
      const longFlagExp = /^--[^-]/;
      const flagParts = flags.split(/[ |,]+/).concat("guard");
      if (shortFlagExp.test(flagParts[0])) shortFlag = flagParts.shift();
      if (longFlagExp.test(flagParts[0])) longFlag = flagParts.shift();
      if (!shortFlag && shortFlagExp.test(flagParts[0]))
        shortFlag = flagParts.shift();
      if (!shortFlag && longFlagExp.test(flagParts[0])) {
        shortFlag = longFlag;
        longFlag = flagParts.shift();
      }
      if (flagParts[0].startsWith("-")) {
        const unsupportedFlag = flagParts[0];
        const baseError = `option creation failed due to '${unsupportedFlag}' in option flags '${flags}'`;
        if (/^-[^-][^-]/.test(unsupportedFlag))
          throw new Error(
            `${baseError}
- a short flag is a single dash and a single character
  - either use a single dash and a single character (for a short flag)
  - or use a double dash for a long option (and can have two, like '--ws, --workspace')`
          );
        if (shortFlagExp.test(unsupportedFlag))
          throw new Error(`${baseError}
- too many short flags`);
        if (longFlagExp.test(unsupportedFlag))
          throw new Error(`${baseError}
- too many long flags`);
        throw new Error(`${baseError}
- unrecognised flag format`);
      }
      if (shortFlag === void 0 && longFlag === void 0)
        throw new Error(
          `option creation failed due to no flags found in '${flags}'.`
        );
      return { shortFlag, longFlag };
    }
    exports.Option = Option2;
    exports.DualOptions = DualOptions;
  }
});

// node_modules/commander/lib/suggestSimilar.js
var require_suggestSimilar = __commonJS({
  "node_modules/commander/lib/suggestSimilar.js"(exports) {
    "use strict";
    var maxDistance = 3;
    function editDistance(a, b) {
      if (Math.abs(a.length - b.length) > maxDistance)
        return Math.max(a.length, b.length);
      const d = [];
      for (let i = 0; i <= a.length; i++) {
        d[i] = [i];
      }
      for (let j = 0; j <= b.length; j++) {
        d[0][j] = j;
      }
      for (let j = 1; j <= b.length; j++) {
        for (let i = 1; i <= a.length; i++) {
          let cost = 1;
          if (a[i - 1] === b[j - 1]) {
            cost = 0;
          } else {
            cost = 1;
          }
          d[i][j] = Math.min(
            d[i - 1][j] + 1,
            // deletion
            d[i][j - 1] + 1,
            // insertion
            d[i - 1][j - 1] + cost
            // substitution
          );
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
            d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
          }
        }
      }
      return d[a.length][b.length];
    }
    function suggestSimilar(word, candidates) {
      if (!candidates || candidates.length === 0) return "";
      candidates = Array.from(new Set(candidates));
      const searchingOptions = word.startsWith("--");
      if (searchingOptions) {
        word = word.slice(2);
        candidates = candidates.map((candidate) => candidate.slice(2));
      }
      let similar = [];
      let bestDistance = maxDistance;
      const minSimilarity = 0.4;
      candidates.forEach((candidate) => {
        if (candidate.length <= 1) return;
        const distance = editDistance(word, candidate);
        const length = Math.max(word.length, candidate.length);
        const similarity = (length - distance) / length;
        if (similarity > minSimilarity) {
          if (distance < bestDistance) {
            bestDistance = distance;
            similar = [candidate];
          } else if (distance === bestDistance) {
            similar.push(candidate);
          }
        }
      });
      similar.sort((a, b) => a.localeCompare(b));
      if (searchingOptions) {
        similar = similar.map((candidate) => `--${candidate}`);
      }
      if (similar.length > 1) {
        return `
(Did you mean one of ${similar.join(", ")}?)`;
      }
      if (similar.length === 1) {
        return `
(Did you mean ${similar[0]}?)`;
      }
      return "";
    }
    exports.suggestSimilar = suggestSimilar;
  }
});

// node_modules/commander/lib/command.js
var require_command = __commonJS({
  "node_modules/commander/lib/command.js"(exports) {
    "use strict";
    var EventEmitter = __require("events").EventEmitter;
    var childProcess = __require("child_process");
    var path = __require("path");
    var fs = __require("fs");
    var process2 = __require("process");
    var { Argument: Argument2, humanReadableArgName } = require_argument();
    var { CommanderError: CommanderError2 } = require_error();
    var { Help: Help2, stripColor } = require_help();
    var { Option: Option2, DualOptions } = require_option();
    var { suggestSimilar } = require_suggestSimilar();
    var Command2 = class _Command extends EventEmitter {
      /**
       * Initialize a new `Command`.
       *
       * @param {string} [name]
       */
      constructor(name) {
        super();
        this.commands = [];
        this.options = [];
        this.parent = null;
        this._allowUnknownOption = false;
        this._allowExcessArguments = false;
        this.registeredArguments = [];
        this._args = this.registeredArguments;
        this.args = [];
        this.rawArgs = [];
        this.processedArgs = [];
        this._scriptPath = null;
        this._name = name || "";
        this._optionValues = {};
        this._optionValueSources = {};
        this._storeOptionsAsProperties = false;
        this._actionHandler = null;
        this._executableHandler = false;
        this._executableFile = null;
        this._executableDir = null;
        this._defaultCommandName = null;
        this._exitCallback = null;
        this._aliases = [];
        this._combineFlagAndOptionalValue = true;
        this._description = "";
        this._summary = "";
        this._argsDescription = void 0;
        this._enablePositionalOptions = false;
        this._passThroughOptions = false;
        this._lifeCycleHooks = {};
        this._showHelpAfterError = false;
        this._showSuggestionAfterError = true;
        this._savedState = null;
        this._outputConfiguration = {
          writeOut: (str) => process2.stdout.write(str),
          writeErr: (str) => process2.stderr.write(str),
          outputError: (str, write) => write(str),
          getOutHelpWidth: () => process2.stdout.isTTY ? process2.stdout.columns : void 0,
          getErrHelpWidth: () => process2.stderr.isTTY ? process2.stderr.columns : void 0,
          getOutHasColors: () => useColor() ?? (process2.stdout.isTTY && process2.stdout.hasColors?.()),
          getErrHasColors: () => useColor() ?? (process2.stderr.isTTY && process2.stderr.hasColors?.()),
          stripColor: (str) => stripColor(str)
        };
        this._hidden = false;
        this._helpOption = void 0;
        this._addImplicitHelpCommand = void 0;
        this._helpCommand = void 0;
        this._helpConfiguration = {};
      }
      /**
       * Copy settings that are useful to have in common across root command and subcommands.
       *
       * (Used internally when adding a command using `.command()` so subcommands inherit parent settings.)
       *
       * @param {Command} sourceCommand
       * @return {Command} `this` command for chaining
       */
      copyInheritedSettings(sourceCommand) {
        this._outputConfiguration = sourceCommand._outputConfiguration;
        this._helpOption = sourceCommand._helpOption;
        this._helpCommand = sourceCommand._helpCommand;
        this._helpConfiguration = sourceCommand._helpConfiguration;
        this._exitCallback = sourceCommand._exitCallback;
        this._storeOptionsAsProperties = sourceCommand._storeOptionsAsProperties;
        this._combineFlagAndOptionalValue = sourceCommand._combineFlagAndOptionalValue;
        this._allowExcessArguments = sourceCommand._allowExcessArguments;
        this._enablePositionalOptions = sourceCommand._enablePositionalOptions;
        this._showHelpAfterError = sourceCommand._showHelpAfterError;
        this._showSuggestionAfterError = sourceCommand._showSuggestionAfterError;
        return this;
      }
      /**
       * @returns {Command[]}
       * @private
       */
      _getCommandAndAncestors() {
        const result = [];
        for (let command = this; command; command = command.parent) {
          result.push(command);
        }
        return result;
      }
      /**
       * Define a command.
       *
       * There are two styles of command: pay attention to where to put the description.
       *
       * @example
       * // Command implemented using action handler (description is supplied separately to `.command`)
       * program
       *   .command('clone <source> [destination]')
       *   .description('clone a repository into a newly created directory')
       *   .action((source, destination) => {
       *     console.log('clone command called');
       *   });
       *
       * // Command implemented using separate executable file (description is second parameter to `.command`)
       * program
       *   .command('start <service>', 'start named service')
       *   .command('stop [service]', 'stop named service, or all if no name supplied');
       *
       * @param {string} nameAndArgs - command name and arguments, args are `<required>` or `[optional]` and last may also be `variadic...`
       * @param {(object | string)} [actionOptsOrExecDesc] - configuration options (for action), or description (for executable)
       * @param {object} [execOpts] - configuration options (for executable)
       * @return {Command} returns new command for action handler, or `this` for executable command
       */
      command(nameAndArgs, actionOptsOrExecDesc, execOpts) {
        let desc = actionOptsOrExecDesc;
        let opts = execOpts;
        if (typeof desc === "object" && desc !== null) {
          opts = desc;
          desc = null;
        }
        opts = opts || {};
        const [, name, args] = nameAndArgs.match(/([^ ]+) *(.*)/);
        const cmd = this.createCommand(name);
        if (desc) {
          cmd.description(desc);
          cmd._executableHandler = true;
        }
        if (opts.isDefault) this._defaultCommandName = cmd._name;
        cmd._hidden = !!(opts.noHelp || opts.hidden);
        cmd._executableFile = opts.executableFile || null;
        if (args) cmd.arguments(args);
        this._registerCommand(cmd);
        cmd.parent = this;
        cmd.copyInheritedSettings(this);
        if (desc) return this;
        return cmd;
      }
      /**
       * Factory routine to create a new unattached command.
       *
       * See .command() for creating an attached subcommand, which uses this routine to
       * create the command. You can override createCommand to customise subcommands.
       *
       * @param {string} [name]
       * @return {Command} new command
       */
      createCommand(name) {
        return new _Command(name);
      }
      /**
       * You can customise the help with a subclass of Help by overriding createHelp,
       * or by overriding Help properties using configureHelp().
       *
       * @return {Help}
       */
      createHelp() {
        return Object.assign(new Help2(), this.configureHelp());
      }
      /**
       * You can customise the help by overriding Help properties using configureHelp(),
       * or with a subclass of Help by overriding createHelp().
       *
       * @param {object} [configuration] - configuration options
       * @return {(Command | object)} `this` command for chaining, or stored configuration
       */
      configureHelp(configuration) {
        if (configuration === void 0) return this._helpConfiguration;
        this._helpConfiguration = configuration;
        return this;
      }
      /**
       * The default output goes to stdout and stderr. You can customise this for special
       * applications. You can also customise the display of errors by overriding outputError.
       *
       * The configuration properties are all functions:
       *
       *     // change how output being written, defaults to stdout and stderr
       *     writeOut(str)
       *     writeErr(str)
       *     // change how output being written for errors, defaults to writeErr
       *     outputError(str, write) // used for displaying errors and not used for displaying help
       *     // specify width for wrapping help
       *     getOutHelpWidth()
       *     getErrHelpWidth()
       *     // color support, currently only used with Help
       *     getOutHasColors()
       *     getErrHasColors()
       *     stripColor() // used to remove ANSI escape codes if output does not have colors
       *
       * @param {object} [configuration] - configuration options
       * @return {(Command | object)} `this` command for chaining, or stored configuration
       */
      configureOutput(configuration) {
        if (configuration === void 0) return this._outputConfiguration;
        Object.assign(this._outputConfiguration, configuration);
        return this;
      }
      /**
       * Display the help or a custom message after an error occurs.
       *
       * @param {(boolean|string)} [displayHelp]
       * @return {Command} `this` command for chaining
       */
      showHelpAfterError(displayHelp = true) {
        if (typeof displayHelp !== "string") displayHelp = !!displayHelp;
        this._showHelpAfterError = displayHelp;
        return this;
      }
      /**
       * Display suggestion of similar commands for unknown commands, or options for unknown options.
       *
       * @param {boolean} [displaySuggestion]
       * @return {Command} `this` command for chaining
       */
      showSuggestionAfterError(displaySuggestion = true) {
        this._showSuggestionAfterError = !!displaySuggestion;
        return this;
      }
      /**
       * Add a prepared subcommand.
       *
       * See .command() for creating an attached subcommand which inherits settings from its parent.
       *
       * @param {Command} cmd - new subcommand
       * @param {object} [opts] - configuration options
       * @return {Command} `this` command for chaining
       */
      addCommand(cmd, opts) {
        if (!cmd._name) {
          throw new Error(`Command passed to .addCommand() must have a name
- specify the name in Command constructor or using .name()`);
        }
        opts = opts || {};
        if (opts.isDefault) this._defaultCommandName = cmd._name;
        if (opts.noHelp || opts.hidden) cmd._hidden = true;
        this._registerCommand(cmd);
        cmd.parent = this;
        cmd._checkForBrokenPassThrough();
        return this;
      }
      /**
       * Factory routine to create a new unattached argument.
       *
       * See .argument() for creating an attached argument, which uses this routine to
       * create the argument. You can override createArgument to return a custom argument.
       *
       * @param {string} name
       * @param {string} [description]
       * @return {Argument} new argument
       */
      createArgument(name, description) {
        return new Argument2(name, description);
      }
      /**
       * Define argument syntax for command.
       *
       * The default is that the argument is required, and you can explicitly
       * indicate this with <> around the name. Put [] around the name for an optional argument.
       *
       * @example
       * program.argument('<input-file>');
       * program.argument('[output-file]');
       *
       * @param {string} name
       * @param {string} [description]
       * @param {(Function|*)} [fn] - custom argument processing function
       * @param {*} [defaultValue]
       * @return {Command} `this` command for chaining
       */
      argument(name, description, fn, defaultValue) {
        const argument = this.createArgument(name, description);
        if (typeof fn === "function") {
          argument.default(defaultValue).argParser(fn);
        } else {
          argument.default(fn);
        }
        this.addArgument(argument);
        return this;
      }
      /**
       * Define argument syntax for command, adding multiple at once (without descriptions).
       *
       * See also .argument().
       *
       * @example
       * program.arguments('<cmd> [env]');
       *
       * @param {string} names
       * @return {Command} `this` command for chaining
       */
      arguments(names) {
        names.trim().split(/ +/).forEach((detail) => {
          this.argument(detail);
        });
        return this;
      }
      /**
       * Define argument syntax for command, adding a prepared argument.
       *
       * @param {Argument} argument
       * @return {Command} `this` command for chaining
       */
      addArgument(argument) {
        const previousArgument = this.registeredArguments.slice(-1)[0];
        if (previousArgument && previousArgument.variadic) {
          throw new Error(
            `only the last argument can be variadic '${previousArgument.name()}'`
          );
        }
        if (argument.required && argument.defaultValue !== void 0 && argument.parseArg === void 0) {
          throw new Error(
            `a default value for a required argument is never used: '${argument.name()}'`
          );
        }
        this.registeredArguments.push(argument);
        return this;
      }
      /**
       * Customise or override default help command. By default a help command is automatically added if your command has subcommands.
       *
       * @example
       *    program.helpCommand('help [cmd]');
       *    program.helpCommand('help [cmd]', 'show help');
       *    program.helpCommand(false); // suppress default help command
       *    program.helpCommand(true); // add help command even if no subcommands
       *
       * @param {string|boolean} enableOrNameAndArgs - enable with custom name and/or arguments, or boolean to override whether added
       * @param {string} [description] - custom description
       * @return {Command} `this` command for chaining
       */
      helpCommand(enableOrNameAndArgs, description) {
        if (typeof enableOrNameAndArgs === "boolean") {
          this._addImplicitHelpCommand = enableOrNameAndArgs;
          return this;
        }
        enableOrNameAndArgs = enableOrNameAndArgs ?? "help [command]";
        const [, helpName, helpArgs] = enableOrNameAndArgs.match(/([^ ]+) *(.*)/);
        const helpDescription = description ?? "display help for command";
        const helpCommand = this.createCommand(helpName);
        helpCommand.helpOption(false);
        if (helpArgs) helpCommand.arguments(helpArgs);
        if (helpDescription) helpCommand.description(helpDescription);
        this._addImplicitHelpCommand = true;
        this._helpCommand = helpCommand;
        return this;
      }
      /**
       * Add prepared custom help command.
       *
       * @param {(Command|string|boolean)} helpCommand - custom help command, or deprecated enableOrNameAndArgs as for `.helpCommand()`
       * @param {string} [deprecatedDescription] - deprecated custom description used with custom name only
       * @return {Command} `this` command for chaining
       */
      addHelpCommand(helpCommand, deprecatedDescription) {
        if (typeof helpCommand !== "object") {
          this.helpCommand(helpCommand, deprecatedDescription);
          return this;
        }
        this._addImplicitHelpCommand = true;
        this._helpCommand = helpCommand;
        return this;
      }
      /**
       * Lazy create help command.
       *
       * @return {(Command|null)}
       * @package
       */
      _getHelpCommand() {
        const hasImplicitHelpCommand = this._addImplicitHelpCommand ?? (this.commands.length && !this._actionHandler && !this._findCommand("help"));
        if (hasImplicitHelpCommand) {
          if (this._helpCommand === void 0) {
            this.helpCommand(void 0, void 0);
          }
          return this._helpCommand;
        }
        return null;
      }
      /**
       * Add hook for life cycle event.
       *
       * @param {string} event
       * @param {Function} listener
       * @return {Command} `this` command for chaining
       */
      hook(event, listener) {
        const allowedValues = ["preSubcommand", "preAction", "postAction"];
        if (!allowedValues.includes(event)) {
          throw new Error(`Unexpected value for event passed to hook : '${event}'.
Expecting one of '${allowedValues.join("', '")}'`);
        }
        if (this._lifeCycleHooks[event]) {
          this._lifeCycleHooks[event].push(listener);
        } else {
          this._lifeCycleHooks[event] = [listener];
        }
        return this;
      }
      /**
       * Register callback to use as replacement for calling process.exit.
       *
       * @param {Function} [fn] optional callback which will be passed a CommanderError, defaults to throwing
       * @return {Command} `this` command for chaining
       */
      exitOverride(fn) {
        if (fn) {
          this._exitCallback = fn;
        } else {
          this._exitCallback = (err) => {
            if (err.code !== "commander.executeSubCommandAsync") {
              throw err;
            } else {
            }
          };
        }
        return this;
      }
      /**
       * Call process.exit, and _exitCallback if defined.
       *
       * @param {number} exitCode exit code for using with process.exit
       * @param {string} code an id string representing the error
       * @param {string} message human-readable description of the error
       * @return never
       * @private
       */
      _exit(exitCode, code, message) {
        if (this._exitCallback) {
          this._exitCallback(new CommanderError2(exitCode, code, message));
        }
        process2.exit(exitCode);
      }
      /**
       * Register callback `fn` for the command.
       *
       * @example
       * program
       *   .command('serve')
       *   .description('start service')
       *   .action(function() {
       *      // do work here
       *   });
       *
       * @param {Function} fn
       * @return {Command} `this` command for chaining
       */
      action(fn) {
        const listener = (args) => {
          const expectedArgsCount = this.registeredArguments.length;
          const actionArgs = args.slice(0, expectedArgsCount);
          if (this._storeOptionsAsProperties) {
            actionArgs[expectedArgsCount] = this;
          } else {
            actionArgs[expectedArgsCount] = this.opts();
          }
          actionArgs.push(this);
          return fn.apply(this, actionArgs);
        };
        this._actionHandler = listener;
        return this;
      }
      /**
       * Factory routine to create a new unattached option.
       *
       * See .option() for creating an attached option, which uses this routine to
       * create the option. You can override createOption to return a custom option.
       *
       * @param {string} flags
       * @param {string} [description]
       * @return {Option} new option
       */
      createOption(flags, description) {
        return new Option2(flags, description);
      }
      /**
       * Wrap parseArgs to catch 'commander.invalidArgument'.
       *
       * @param {(Option | Argument)} target
       * @param {string} value
       * @param {*} previous
       * @param {string} invalidArgumentMessage
       * @private
       */
      _callParseArg(target, value, previous, invalidArgumentMessage) {
        try {
          return target.parseArg(value, previous);
        } catch (err) {
          if (err.code === "commander.invalidArgument") {
            const message = `${invalidArgumentMessage} ${err.message}`;
            this.error(message, { exitCode: err.exitCode, code: err.code });
          }
          throw err;
        }
      }
      /**
       * Check for option flag conflicts.
       * Register option if no conflicts found, or throw on conflict.
       *
       * @param {Option} option
       * @private
       */
      _registerOption(option) {
        const matchingOption = option.short && this._findOption(option.short) || option.long && this._findOption(option.long);
        if (matchingOption) {
          const matchingFlag = option.long && this._findOption(option.long) ? option.long : option.short;
          throw new Error(`Cannot add option '${option.flags}'${this._name && ` to command '${this._name}'`} due to conflicting flag '${matchingFlag}'
-  already used by option '${matchingOption.flags}'`);
        }
        this.options.push(option);
      }
      /**
       * Check for command name and alias conflicts with existing commands.
       * Register command if no conflicts found, or throw on conflict.
       *
       * @param {Command} command
       * @private
       */
      _registerCommand(command) {
        const knownBy = (cmd) => {
          return [cmd.name()].concat(cmd.aliases());
        };
        const alreadyUsed = knownBy(command).find(
          (name) => this._findCommand(name)
        );
        if (alreadyUsed) {
          const existingCmd = knownBy(this._findCommand(alreadyUsed)).join("|");
          const newCmd = knownBy(command).join("|");
          throw new Error(
            `cannot add command '${newCmd}' as already have command '${existingCmd}'`
          );
        }
        this.commands.push(command);
      }
      /**
       * Add an option.
       *
       * @param {Option} option
       * @return {Command} `this` command for chaining
       */
      addOption(option) {
        this._registerOption(option);
        const oname = option.name();
        const name = option.attributeName();
        if (option.negate) {
          const positiveLongFlag = option.long.replace(/^--no-/, "--");
          if (!this._findOption(positiveLongFlag)) {
            this.setOptionValueWithSource(
              name,
              option.defaultValue === void 0 ? true : option.defaultValue,
              "default"
            );
          }
        } else if (option.defaultValue !== void 0) {
          this.setOptionValueWithSource(name, option.defaultValue, "default");
        }
        const handleOptionValue = (val, invalidValueMessage, valueSource) => {
          if (val == null && option.presetArg !== void 0) {
            val = option.presetArg;
          }
          const oldValue = this.getOptionValue(name);
          if (val !== null && option.parseArg) {
            val = this._callParseArg(option, val, oldValue, invalidValueMessage);
          } else if (val !== null && option.variadic) {
            val = option._concatValue(val, oldValue);
          }
          if (val == null) {
            if (option.negate) {
              val = false;
            } else if (option.isBoolean() || option.optional) {
              val = true;
            } else {
              val = "";
            }
          }
          this.setOptionValueWithSource(name, val, valueSource);
        };
        this.on("option:" + oname, (val) => {
          const invalidValueMessage = `error: option '${option.flags}' argument '${val}' is invalid.`;
          handleOptionValue(val, invalidValueMessage, "cli");
        });
        if (option.envVar) {
          this.on("optionEnv:" + oname, (val) => {
            const invalidValueMessage = `error: option '${option.flags}' value '${val}' from env '${option.envVar}' is invalid.`;
            handleOptionValue(val, invalidValueMessage, "env");
          });
        }
        return this;
      }
      /**
       * Internal implementation shared by .option() and .requiredOption()
       *
       * @return {Command} `this` command for chaining
       * @private
       */
      _optionEx(config, flags, description, fn, defaultValue) {
        if (typeof flags === "object" && flags instanceof Option2) {
          throw new Error(
            "To add an Option object use addOption() instead of option() or requiredOption()"
          );
        }
        const option = this.createOption(flags, description);
        option.makeOptionMandatory(!!config.mandatory);
        if (typeof fn === "function") {
          option.default(defaultValue).argParser(fn);
        } else if (fn instanceof RegExp) {
          const regex = fn;
          fn = (val, def) => {
            const m = regex.exec(val);
            return m ? m[0] : def;
          };
          option.default(defaultValue).argParser(fn);
        } else {
          option.default(fn);
        }
        return this.addOption(option);
      }
      /**
       * Define option with `flags`, `description`, and optional argument parsing function or `defaultValue` or both.
       *
       * The `flags` string contains the short and/or long flags, separated by comma, a pipe or space. A required
       * option-argument is indicated by `<>` and an optional option-argument by `[]`.
       *
       * See the README for more details, and see also addOption() and requiredOption().
       *
       * @example
       * program
       *     .option('-p, --pepper', 'add pepper')
       *     .option('--pt, --pizza-type <TYPE>', 'type of pizza') // required option-argument
       *     .option('-c, --cheese [CHEESE]', 'add extra cheese', 'mozzarella') // optional option-argument with default
       *     .option('-t, --tip <VALUE>', 'add tip to purchase cost', parseFloat) // custom parse function
       *
       * @param {string} flags
       * @param {string} [description]
       * @param {(Function|*)} [parseArg] - custom option processing function or default value
       * @param {*} [defaultValue]
       * @return {Command} `this` command for chaining
       */
      option(flags, description, parseArg, defaultValue) {
        return this._optionEx({}, flags, description, parseArg, defaultValue);
      }
      /**
       * Add a required option which must have a value after parsing. This usually means
       * the option must be specified on the command line. (Otherwise the same as .option().)
       *
       * The `flags` string contains the short and/or long flags, separated by comma, a pipe or space.
       *
       * @param {string} flags
       * @param {string} [description]
       * @param {(Function|*)} [parseArg] - custom option processing function or default value
       * @param {*} [defaultValue]
       * @return {Command} `this` command for chaining
       */
      requiredOption(flags, description, parseArg, defaultValue) {
        return this._optionEx(
          { mandatory: true },
          flags,
          description,
          parseArg,
          defaultValue
        );
      }
      /**
       * Alter parsing of short flags with optional values.
       *
       * @example
       * // for `.option('-f,--flag [value]'):
       * program.combineFlagAndOptionalValue(true);  // `-f80` is treated like `--flag=80`, this is the default behaviour
       * program.combineFlagAndOptionalValue(false) // `-fb` is treated like `-f -b`
       *
       * @param {boolean} [combine] - if `true` or omitted, an optional value can be specified directly after the flag.
       * @return {Command} `this` command for chaining
       */
      combineFlagAndOptionalValue(combine = true) {
        this._combineFlagAndOptionalValue = !!combine;
        return this;
      }
      /**
       * Allow unknown options on the command line.
       *
       * @param {boolean} [allowUnknown] - if `true` or omitted, no error will be thrown for unknown options.
       * @return {Command} `this` command for chaining
       */
      allowUnknownOption(allowUnknown = true) {
        this._allowUnknownOption = !!allowUnknown;
        return this;
      }
      /**
       * Allow excess command-arguments on the command line. Pass false to make excess arguments an error.
       *
       * @param {boolean} [allowExcess] - if `true` or omitted, no error will be thrown for excess arguments.
       * @return {Command} `this` command for chaining
       */
      allowExcessArguments(allowExcess = true) {
        this._allowExcessArguments = !!allowExcess;
        return this;
      }
      /**
       * Enable positional options. Positional means global options are specified before subcommands which lets
       * subcommands reuse the same option names, and also enables subcommands to turn on passThroughOptions.
       * The default behaviour is non-positional and global options may appear anywhere on the command line.
       *
       * @param {boolean} [positional]
       * @return {Command} `this` command for chaining
       */
      enablePositionalOptions(positional = true) {
        this._enablePositionalOptions = !!positional;
        return this;
      }
      /**
       * Pass through options that come after command-arguments rather than treat them as command-options,
       * so actual command-options come before command-arguments. Turning this on for a subcommand requires
       * positional options to have been enabled on the program (parent commands).
       * The default behaviour is non-positional and options may appear before or after command-arguments.
       *
       * @param {boolean} [passThrough] for unknown options.
       * @return {Command} `this` command for chaining
       */
      passThroughOptions(passThrough = true) {
        this._passThroughOptions = !!passThrough;
        this._checkForBrokenPassThrough();
        return this;
      }
      /**
       * @private
       */
      _checkForBrokenPassThrough() {
        if (this.parent && this._passThroughOptions && !this.parent._enablePositionalOptions) {
          throw new Error(
            `passThroughOptions cannot be used for '${this._name}' without turning on enablePositionalOptions for parent command(s)`
          );
        }
      }
      /**
       * Whether to store option values as properties on command object,
       * or store separately (specify false). In both cases the option values can be accessed using .opts().
       *
       * @param {boolean} [storeAsProperties=true]
       * @return {Command} `this` command for chaining
       */
      storeOptionsAsProperties(storeAsProperties = true) {
        if (this.options.length) {
          throw new Error("call .storeOptionsAsProperties() before adding options");
        }
        if (Object.keys(this._optionValues).length) {
          throw new Error(
            "call .storeOptionsAsProperties() before setting option values"
          );
        }
        this._storeOptionsAsProperties = !!storeAsProperties;
        return this;
      }
      /**
       * Retrieve option value.
       *
       * @param {string} key
       * @return {object} value
       */
      getOptionValue(key) {
        if (this._storeOptionsAsProperties) {
          return this[key];
        }
        return this._optionValues[key];
      }
      /**
       * Store option value.
       *
       * @param {string} key
       * @param {object} value
       * @return {Command} `this` command for chaining
       */
      setOptionValue(key, value) {
        return this.setOptionValueWithSource(key, value, void 0);
      }
      /**
       * Store option value and where the value came from.
       *
       * @param {string} key
       * @param {object} value
       * @param {string} source - expected values are default/config/env/cli/implied
       * @return {Command} `this` command for chaining
       */
      setOptionValueWithSource(key, value, source) {
        if (this._storeOptionsAsProperties) {
          this[key] = value;
        } else {
          this._optionValues[key] = value;
        }
        this._optionValueSources[key] = source;
        return this;
      }
      /**
       * Get source of option value.
       * Expected values are default | config | env | cli | implied
       *
       * @param {string} key
       * @return {string}
       */
      getOptionValueSource(key) {
        return this._optionValueSources[key];
      }
      /**
       * Get source of option value. See also .optsWithGlobals().
       * Expected values are default | config | env | cli | implied
       *
       * @param {string} key
       * @return {string}
       */
      getOptionValueSourceWithGlobals(key) {
        let source;
        this._getCommandAndAncestors().forEach((cmd) => {
          if (cmd.getOptionValueSource(key) !== void 0) {
            source = cmd.getOptionValueSource(key);
          }
        });
        return source;
      }
      /**
       * Get user arguments from implied or explicit arguments.
       * Side-effects: set _scriptPath if args included script. Used for default program name, and subcommand searches.
       *
       * @private
       */
      _prepareUserArgs(argv, parseOptions) {
        if (argv !== void 0 && !Array.isArray(argv)) {
          throw new Error("first parameter to parse must be array or undefined");
        }
        parseOptions = parseOptions || {};
        if (argv === void 0 && parseOptions.from === void 0) {
          if (process2.versions?.electron) {
            parseOptions.from = "electron";
          }
          const execArgv = process2.execArgv ?? [];
          if (execArgv.includes("-e") || execArgv.includes("--eval") || execArgv.includes("-p") || execArgv.includes("--print")) {
            parseOptions.from = "eval";
          }
        }
        if (argv === void 0) {
          argv = process2.argv;
        }
        this.rawArgs = argv.slice();
        let userArgs;
        switch (parseOptions.from) {
          case void 0:
          case "node":
            this._scriptPath = argv[1];
            userArgs = argv.slice(2);
            break;
          case "electron":
            if (process2.defaultApp) {
              this._scriptPath = argv[1];
              userArgs = argv.slice(2);
            } else {
              userArgs = argv.slice(1);
            }
            break;
          case "user":
            userArgs = argv.slice(0);
            break;
          case "eval":
            userArgs = argv.slice(1);
            break;
          default:
            throw new Error(
              `unexpected parse option { from: '${parseOptions.from}' }`
            );
        }
        if (!this._name && this._scriptPath)
          this.nameFromFilename(this._scriptPath);
        this._name = this._name || "program";
        return userArgs;
      }
      /**
       * Parse `argv`, setting options and invoking commands when defined.
       *
       * Use parseAsync instead of parse if any of your action handlers are async.
       *
       * Call with no parameters to parse `process.argv`. Detects Electron and special node options like `node --eval`. Easy mode!
       *
       * Or call with an array of strings to parse, and optionally where the user arguments start by specifying where the arguments are `from`:
       * - `'node'`: default, `argv[0]` is the application and `argv[1]` is the script being run, with user arguments after that
       * - `'electron'`: `argv[0]` is the application and `argv[1]` varies depending on whether the electron application is packaged
       * - `'user'`: just user arguments
       *
       * @example
       * program.parse(); // parse process.argv and auto-detect electron and special node flags
       * program.parse(process.argv); // assume argv[0] is app and argv[1] is script
       * program.parse(my-args, { from: 'user' }); // just user supplied arguments, nothing special about argv[0]
       *
       * @param {string[]} [argv] - optional, defaults to process.argv
       * @param {object} [parseOptions] - optionally specify style of options with from: node/user/electron
       * @param {string} [parseOptions.from] - where the args are from: 'node', 'user', 'electron'
       * @return {Command} `this` command for chaining
       */
      parse(argv, parseOptions) {
        this._prepareForParse();
        const userArgs = this._prepareUserArgs(argv, parseOptions);
        this._parseCommand([], userArgs);
        return this;
      }
      /**
       * Parse `argv`, setting options and invoking commands when defined.
       *
       * Call with no parameters to parse `process.argv`. Detects Electron and special node options like `node --eval`. Easy mode!
       *
       * Or call with an array of strings to parse, and optionally where the user arguments start by specifying where the arguments are `from`:
       * - `'node'`: default, `argv[0]` is the application and `argv[1]` is the script being run, with user arguments after that
       * - `'electron'`: `argv[0]` is the application and `argv[1]` varies depending on whether the electron application is packaged
       * - `'user'`: just user arguments
       *
       * @example
       * await program.parseAsync(); // parse process.argv and auto-detect electron and special node flags
       * await program.parseAsync(process.argv); // assume argv[0] is app and argv[1] is script
       * await program.parseAsync(my-args, { from: 'user' }); // just user supplied arguments, nothing special about argv[0]
       *
       * @param {string[]} [argv]
       * @param {object} [parseOptions]
       * @param {string} parseOptions.from - where the args are from: 'node', 'user', 'electron'
       * @return {Promise}
       */
      async parseAsync(argv, parseOptions) {
        this._prepareForParse();
        const userArgs = this._prepareUserArgs(argv, parseOptions);
        await this._parseCommand([], userArgs);
        return this;
      }
      _prepareForParse() {
        if (this._savedState === null) {
          this.saveStateBeforeParse();
        } else {
          this.restoreStateBeforeParse();
        }
      }
      /**
       * Called the first time parse is called to save state and allow a restore before subsequent calls to parse.
       * Not usually called directly, but available for subclasses to save their custom state.
       *
       * This is called in a lazy way. Only commands used in parsing chain will have state saved.
       */
      saveStateBeforeParse() {
        this._savedState = {
          // name is stable if supplied by author, but may be unspecified for root command and deduced during parsing
          _name: this._name,
          // option values before parse have default values (including false for negated options)
          // shallow clones
          _optionValues: { ...this._optionValues },
          _optionValueSources: { ...this._optionValueSources }
        };
      }
      /**
       * Restore state before parse for calls after the first.
       * Not usually called directly, but available for subclasses to save their custom state.
       *
       * This is called in a lazy way. Only commands used in parsing chain will have state restored.
       */
      restoreStateBeforeParse() {
        if (this._storeOptionsAsProperties)
          throw new Error(`Can not call parse again when storeOptionsAsProperties is true.
- either make a new Command for each call to parse, or stop storing options as properties`);
        this._name = this._savedState._name;
        this._scriptPath = null;
        this.rawArgs = [];
        this._optionValues = { ...this._savedState._optionValues };
        this._optionValueSources = { ...this._savedState._optionValueSources };
        this.args = [];
        this.processedArgs = [];
      }
      /**
       * Throw if expected executable is missing. Add lots of help for author.
       *
       * @param {string} executableFile
       * @param {string} executableDir
       * @param {string} subcommandName
       */
      _checkForMissingExecutable(executableFile, executableDir, subcommandName) {
        if (fs.existsSync(executableFile)) return;
        const executableDirMessage = executableDir ? `searched for local subcommand relative to directory '${executableDir}'` : "no directory for search for local subcommand, use .executableDir() to supply a custom directory";
        const executableMissing = `'${executableFile}' does not exist
 - if '${subcommandName}' is not meant to be an executable command, remove description parameter from '.command()' and use '.description()' instead
 - if the default executable name is not suitable, use the executableFile option to supply a custom name or path
 - ${executableDirMessage}`;
        throw new Error(executableMissing);
      }
      /**
       * Execute a sub-command executable.
       *
       * @private
       */
      _executeSubCommand(subcommand, args) {
        args = args.slice();
        let launchWithNode = false;
        const sourceExt = [".js", ".ts", ".tsx", ".mjs", ".cjs"];
        function findFile(baseDir, baseName) {
          const localBin = path.resolve(baseDir, baseName);
          if (fs.existsSync(localBin)) return localBin;
          if (sourceExt.includes(path.extname(baseName))) return void 0;
          const foundExt = sourceExt.find(
            (ext) => fs.existsSync(`${localBin}${ext}`)
          );
          if (foundExt) return `${localBin}${foundExt}`;
          return void 0;
        }
        this._checkForMissingMandatoryOptions();
        this._checkForConflictingOptions();
        let executableFile = subcommand._executableFile || `${this._name}-${subcommand._name}`;
        let executableDir = this._executableDir || "";
        if (this._scriptPath) {
          let resolvedScriptPath;
          try {
            resolvedScriptPath = fs.realpathSync(this._scriptPath);
          } catch {
            resolvedScriptPath = this._scriptPath;
          }
          executableDir = path.resolve(
            path.dirname(resolvedScriptPath),
            executableDir
          );
        }
        if (executableDir) {
          let localFile = findFile(executableDir, executableFile);
          if (!localFile && !subcommand._executableFile && this._scriptPath) {
            const legacyName = path.basename(
              this._scriptPath,
              path.extname(this._scriptPath)
            );
            if (legacyName !== this._name) {
              localFile = findFile(
                executableDir,
                `${legacyName}-${subcommand._name}`
              );
            }
          }
          executableFile = localFile || executableFile;
        }
        launchWithNode = sourceExt.includes(path.extname(executableFile));
        let proc;
        if (process2.platform !== "win32") {
          if (launchWithNode) {
            args.unshift(executableFile);
            args = incrementNodeInspectorPort(process2.execArgv).concat(args);
            proc = childProcess.spawn(process2.argv[0], args, { stdio: "inherit" });
          } else {
            proc = childProcess.spawn(executableFile, args, { stdio: "inherit" });
          }
        } else {
          this._checkForMissingExecutable(
            executableFile,
            executableDir,
            subcommand._name
          );
          args.unshift(executableFile);
          args = incrementNodeInspectorPort(process2.execArgv).concat(args);
          proc = childProcess.spawn(process2.execPath, args, { stdio: "inherit" });
        }
        if (!proc.killed) {
          const signals = ["SIGUSR1", "SIGUSR2", "SIGTERM", "SIGINT", "SIGHUP"];
          signals.forEach((signal) => {
            process2.on(signal, () => {
              if (proc.killed === false && proc.exitCode === null) {
                proc.kill(signal);
              }
            });
          });
        }
        const exitCallback = this._exitCallback;
        proc.on("close", (code) => {
          code = code ?? 1;
          if (!exitCallback) {
            process2.exit(code);
          } else {
            exitCallback(
              new CommanderError2(
                code,
                "commander.executeSubCommandAsync",
                "(close)"
              )
            );
          }
        });
        proc.on("error", (err) => {
          if (err.code === "ENOENT") {
            this._checkForMissingExecutable(
              executableFile,
              executableDir,
              subcommand._name
            );
          } else if (err.code === "EACCES") {
            throw new Error(`'${executableFile}' not executable`);
          }
          if (!exitCallback) {
            process2.exit(1);
          } else {
            const wrappedError = new CommanderError2(
              1,
              "commander.executeSubCommandAsync",
              "(error)"
            );
            wrappedError.nestedError = err;
            exitCallback(wrappedError);
          }
        });
        this.runningCommand = proc;
      }
      /**
       * @private
       */
      _dispatchSubcommand(commandName, operands, unknown) {
        const subCommand = this._findCommand(commandName);
        if (!subCommand) this.help({ error: true });
        subCommand._prepareForParse();
        let promiseChain;
        promiseChain = this._chainOrCallSubCommandHook(
          promiseChain,
          subCommand,
          "preSubcommand"
        );
        promiseChain = this._chainOrCall(promiseChain, () => {
          if (subCommand._executableHandler) {
            this._executeSubCommand(subCommand, operands.concat(unknown));
          } else {
            return subCommand._parseCommand(operands, unknown);
          }
        });
        return promiseChain;
      }
      /**
       * Invoke help directly if possible, or dispatch if necessary.
       * e.g. help foo
       *
       * @private
       */
      _dispatchHelpCommand(subcommandName) {
        if (!subcommandName) {
          this.help();
        }
        const subCommand = this._findCommand(subcommandName);
        if (subCommand && !subCommand._executableHandler) {
          subCommand.help();
        }
        return this._dispatchSubcommand(
          subcommandName,
          [],
          [this._getHelpOption()?.long ?? this._getHelpOption()?.short ?? "--help"]
        );
      }
      /**
       * Check this.args against expected this.registeredArguments.
       *
       * @private
       */
      _checkNumberOfArguments() {
        this.registeredArguments.forEach((arg, i) => {
          if (arg.required && this.args[i] == null) {
            this.missingArgument(arg.name());
          }
        });
        if (this.registeredArguments.length > 0 && this.registeredArguments[this.registeredArguments.length - 1].variadic) {
          return;
        }
        if (this.args.length > this.registeredArguments.length) {
          this._excessArguments(this.args);
        }
      }
      /**
       * Process this.args using this.registeredArguments and save as this.processedArgs!
       *
       * @private
       */
      _processArguments() {
        const myParseArg = (argument, value, previous) => {
          let parsedValue = value;
          if (value !== null && argument.parseArg) {
            const invalidValueMessage = `error: command-argument value '${value}' is invalid for argument '${argument.name()}'.`;
            parsedValue = this._callParseArg(
              argument,
              value,
              previous,
              invalidValueMessage
            );
          }
          return parsedValue;
        };
        this._checkNumberOfArguments();
        const processedArgs = [];
        this.registeredArguments.forEach((declaredArg, index) => {
          let value = declaredArg.defaultValue;
          if (declaredArg.variadic) {
            if (index < this.args.length) {
              value = this.args.slice(index);
              if (declaredArg.parseArg) {
                value = value.reduce((processed, v) => {
                  return myParseArg(declaredArg, v, processed);
                }, declaredArg.defaultValue);
              }
            } else if (value === void 0) {
              value = [];
            }
          } else if (index < this.args.length) {
            value = this.args[index];
            if (declaredArg.parseArg) {
              value = myParseArg(declaredArg, value, declaredArg.defaultValue);
            }
          }
          processedArgs[index] = value;
        });
        this.processedArgs = processedArgs;
      }
      /**
       * Once we have a promise we chain, but call synchronously until then.
       *
       * @param {(Promise|undefined)} promise
       * @param {Function} fn
       * @return {(Promise|undefined)}
       * @private
       */
      _chainOrCall(promise, fn) {
        if (promise && promise.then && typeof promise.then === "function") {
          return promise.then(() => fn());
        }
        return fn();
      }
      /**
       *
       * @param {(Promise|undefined)} promise
       * @param {string} event
       * @return {(Promise|undefined)}
       * @private
       */
      _chainOrCallHooks(promise, event) {
        let result = promise;
        const hooks = [];
        this._getCommandAndAncestors().reverse().filter((cmd) => cmd._lifeCycleHooks[event] !== void 0).forEach((hookedCommand) => {
          hookedCommand._lifeCycleHooks[event].forEach((callback) => {
            hooks.push({ hookedCommand, callback });
          });
        });
        if (event === "postAction") {
          hooks.reverse();
        }
        hooks.forEach((hookDetail) => {
          result = this._chainOrCall(result, () => {
            return hookDetail.callback(hookDetail.hookedCommand, this);
          });
        });
        return result;
      }
      /**
       *
       * @param {(Promise|undefined)} promise
       * @param {Command} subCommand
       * @param {string} event
       * @return {(Promise|undefined)}
       * @private
       */
      _chainOrCallSubCommandHook(promise, subCommand, event) {
        let result = promise;
        if (this._lifeCycleHooks[event] !== void 0) {
          this._lifeCycleHooks[event].forEach((hook) => {
            result = this._chainOrCall(result, () => {
              return hook(this, subCommand);
            });
          });
        }
        return result;
      }
      /**
       * Process arguments in context of this command.
       * Returns action result, in case it is a promise.
       *
       * @private
       */
      _parseCommand(operands, unknown) {
        const parsed = this.parseOptions(unknown);
        this._parseOptionsEnv();
        this._parseOptionsImplied();
        operands = operands.concat(parsed.operands);
        unknown = parsed.unknown;
        this.args = operands.concat(unknown);
        if (operands && this._findCommand(operands[0])) {
          return this._dispatchSubcommand(operands[0], operands.slice(1), unknown);
        }
        if (this._getHelpCommand() && operands[0] === this._getHelpCommand().name()) {
          return this._dispatchHelpCommand(operands[1]);
        }
        if (this._defaultCommandName) {
          this._outputHelpIfRequested(unknown);
          return this._dispatchSubcommand(
            this._defaultCommandName,
            operands,
            unknown
          );
        }
        if (this.commands.length && this.args.length === 0 && !this._actionHandler && !this._defaultCommandName) {
          this.help({ error: true });
        }
        this._outputHelpIfRequested(parsed.unknown);
        this._checkForMissingMandatoryOptions();
        this._checkForConflictingOptions();
        const checkForUnknownOptions = () => {
          if (parsed.unknown.length > 0) {
            this.unknownOption(parsed.unknown[0]);
          }
        };
        const commandEvent = `command:${this.name()}`;
        if (this._actionHandler) {
          checkForUnknownOptions();
          this._processArguments();
          let promiseChain;
          promiseChain = this._chainOrCallHooks(promiseChain, "preAction");
          promiseChain = this._chainOrCall(
            promiseChain,
            () => this._actionHandler(this.processedArgs)
          );
          if (this.parent) {
            promiseChain = this._chainOrCall(promiseChain, () => {
              this.parent.emit(commandEvent, operands, unknown);
            });
          }
          promiseChain = this._chainOrCallHooks(promiseChain, "postAction");
          return promiseChain;
        }
        if (this.parent && this.parent.listenerCount(commandEvent)) {
          checkForUnknownOptions();
          this._processArguments();
          this.parent.emit(commandEvent, operands, unknown);
        } else if (operands.length) {
          if (this._findCommand("*")) {
            return this._dispatchSubcommand("*", operands, unknown);
          }
          if (this.listenerCount("command:*")) {
            this.emit("command:*", operands, unknown);
          } else if (this.commands.length) {
            this.unknownCommand();
          } else {
            checkForUnknownOptions();
            this._processArguments();
          }
        } else if (this.commands.length) {
          checkForUnknownOptions();
          this.help({ error: true });
        } else {
          checkForUnknownOptions();
          this._processArguments();
        }
      }
      /**
       * Find matching command.
       *
       * @private
       * @return {Command | undefined}
       */
      _findCommand(name) {
        if (!name) return void 0;
        return this.commands.find(
          (cmd) => cmd._name === name || cmd._aliases.includes(name)
        );
      }
      /**
       * Return an option matching `arg` if any.
       *
       * @param {string} arg
       * @return {Option}
       * @package
       */
      _findOption(arg) {
        return this.options.find((option) => option.is(arg));
      }
      /**
       * Display an error message if a mandatory option does not have a value.
       * Called after checking for help flags in leaf subcommand.
       *
       * @private
       */
      _checkForMissingMandatoryOptions() {
        this._getCommandAndAncestors().forEach((cmd) => {
          cmd.options.forEach((anOption) => {
            if (anOption.mandatory && cmd.getOptionValue(anOption.attributeName()) === void 0) {
              cmd.missingMandatoryOptionValue(anOption);
            }
          });
        });
      }
      /**
       * Display an error message if conflicting options are used together in this.
       *
       * @private
       */
      _checkForConflictingLocalOptions() {
        const definedNonDefaultOptions = this.options.filter((option) => {
          const optionKey = option.attributeName();
          if (this.getOptionValue(optionKey) === void 0) {
            return false;
          }
          return this.getOptionValueSource(optionKey) !== "default";
        });
        const optionsWithConflicting = definedNonDefaultOptions.filter(
          (option) => option.conflictsWith.length > 0
        );
        optionsWithConflicting.forEach((option) => {
          const conflictingAndDefined = definedNonDefaultOptions.find(
            (defined) => option.conflictsWith.includes(defined.attributeName())
          );
          if (conflictingAndDefined) {
            this._conflictingOption(option, conflictingAndDefined);
          }
        });
      }
      /**
       * Display an error message if conflicting options are used together.
       * Called after checking for help flags in leaf subcommand.
       *
       * @private
       */
      _checkForConflictingOptions() {
        this._getCommandAndAncestors().forEach((cmd) => {
          cmd._checkForConflictingLocalOptions();
        });
      }
      /**
       * Parse options from `argv` removing known options,
       * and return argv split into operands and unknown arguments.
       *
       * Side effects: modifies command by storing options. Does not reset state if called again.
       *
       * Examples:
       *
       *     argv => operands, unknown
       *     --known kkk op => [op], []
       *     op --known kkk => [op], []
       *     sub --unknown uuu op => [sub], [--unknown uuu op]
       *     sub -- --unknown uuu op => [sub --unknown uuu op], []
       *
       * @param {string[]} argv
       * @return {{operands: string[], unknown: string[]}}
       */
      parseOptions(argv) {
        const operands = [];
        const unknown = [];
        let dest = operands;
        const args = argv.slice();
        function maybeOption(arg) {
          return arg.length > 1 && arg[0] === "-";
        }
        let activeVariadicOption = null;
        while (args.length) {
          const arg = args.shift();
          if (arg === "--") {
            if (dest === unknown) dest.push(arg);
            dest.push(...args);
            break;
          }
          if (activeVariadicOption && !maybeOption(arg)) {
            this.emit(`option:${activeVariadicOption.name()}`, arg);
            continue;
          }
          activeVariadicOption = null;
          if (maybeOption(arg)) {
            const option = this._findOption(arg);
            if (option) {
              if (option.required) {
                const value = args.shift();
                if (value === void 0) this.optionMissingArgument(option);
                this.emit(`option:${option.name()}`, value);
              } else if (option.optional) {
                let value = null;
                if (args.length > 0 && !maybeOption(args[0])) {
                  value = args.shift();
                }
                this.emit(`option:${option.name()}`, value);
              } else {
                this.emit(`option:${option.name()}`);
              }
              activeVariadicOption = option.variadic ? option : null;
              continue;
            }
          }
          if (arg.length > 2 && arg[0] === "-" && arg[1] !== "-") {
            const option = this._findOption(`-${arg[1]}`);
            if (option) {
              if (option.required || option.optional && this._combineFlagAndOptionalValue) {
                this.emit(`option:${option.name()}`, arg.slice(2));
              } else {
                this.emit(`option:${option.name()}`);
                args.unshift(`-${arg.slice(2)}`);
              }
              continue;
            }
          }
          if (/^--[^=]+=/.test(arg)) {
            const index = arg.indexOf("=");
            const option = this._findOption(arg.slice(0, index));
            if (option && (option.required || option.optional)) {
              this.emit(`option:${option.name()}`, arg.slice(index + 1));
              continue;
            }
          }
          if (maybeOption(arg)) {
            dest = unknown;
          }
          if ((this._enablePositionalOptions || this._passThroughOptions) && operands.length === 0 && unknown.length === 0) {
            if (this._findCommand(arg)) {
              operands.push(arg);
              if (args.length > 0) unknown.push(...args);
              break;
            } else if (this._getHelpCommand() && arg === this._getHelpCommand().name()) {
              operands.push(arg);
              if (args.length > 0) operands.push(...args);
              break;
            } else if (this._defaultCommandName) {
              unknown.push(arg);
              if (args.length > 0) unknown.push(...args);
              break;
            }
          }
          if (this._passThroughOptions) {
            dest.push(arg);
            if (args.length > 0) dest.push(...args);
            break;
          }
          dest.push(arg);
        }
        return { operands, unknown };
      }
      /**
       * Return an object containing local option values as key-value pairs.
       *
       * @return {object}
       */
      opts() {
        if (this._storeOptionsAsProperties) {
          const result = {};
          const len = this.options.length;
          for (let i = 0; i < len; i++) {
            const key = this.options[i].attributeName();
            result[key] = key === this._versionOptionName ? this._version : this[key];
          }
          return result;
        }
        return this._optionValues;
      }
      /**
       * Return an object containing merged local and global option values as key-value pairs.
       *
       * @return {object}
       */
      optsWithGlobals() {
        return this._getCommandAndAncestors().reduce(
          (combinedOptions, cmd) => Object.assign(combinedOptions, cmd.opts()),
          {}
        );
      }
      /**
       * Display error message and exit (or call exitOverride).
       *
       * @param {string} message
       * @param {object} [errorOptions]
       * @param {string} [errorOptions.code] - an id string representing the error
       * @param {number} [errorOptions.exitCode] - used with process.exit
       */
      error(message, errorOptions) {
        this._outputConfiguration.outputError(
          `${message}
`,
          this._outputConfiguration.writeErr
        );
        if (typeof this._showHelpAfterError === "string") {
          this._outputConfiguration.writeErr(`${this._showHelpAfterError}
`);
        } else if (this._showHelpAfterError) {
          this._outputConfiguration.writeErr("\n");
          this.outputHelp({ error: true });
        }
        const config = errorOptions || {};
        const exitCode = config.exitCode || 1;
        const code = config.code || "commander.error";
        this._exit(exitCode, code, message);
      }
      /**
       * Apply any option related environment variables, if option does
       * not have a value from cli or client code.
       *
       * @private
       */
      _parseOptionsEnv() {
        this.options.forEach((option) => {
          if (option.envVar && option.envVar in process2.env) {
            const optionKey = option.attributeName();
            if (this.getOptionValue(optionKey) === void 0 || ["default", "config", "env"].includes(
              this.getOptionValueSource(optionKey)
            )) {
              if (option.required || option.optional) {
                this.emit(`optionEnv:${option.name()}`, process2.env[option.envVar]);
              } else {
                this.emit(`optionEnv:${option.name()}`);
              }
            }
          }
        });
      }
      /**
       * Apply any implied option values, if option is undefined or default value.
       *
       * @private
       */
      _parseOptionsImplied() {
        const dualHelper = new DualOptions(this.options);
        const hasCustomOptionValue = (optionKey) => {
          return this.getOptionValue(optionKey) !== void 0 && !["default", "implied"].includes(this.getOptionValueSource(optionKey));
        };
        this.options.filter(
          (option) => option.implied !== void 0 && hasCustomOptionValue(option.attributeName()) && dualHelper.valueFromOption(
            this.getOptionValue(option.attributeName()),
            option
          )
        ).forEach((option) => {
          Object.keys(option.implied).filter((impliedKey) => !hasCustomOptionValue(impliedKey)).forEach((impliedKey) => {
            this.setOptionValueWithSource(
              impliedKey,
              option.implied[impliedKey],
              "implied"
            );
          });
        });
      }
      /**
       * Argument `name` is missing.
       *
       * @param {string} name
       * @private
       */
      missingArgument(name) {
        const message = `error: missing required argument '${name}'`;
        this.error(message, { code: "commander.missingArgument" });
      }
      /**
       * `Option` is missing an argument.
       *
       * @param {Option} option
       * @private
       */
      optionMissingArgument(option) {
        const message = `error: option '${option.flags}' argument missing`;
        this.error(message, { code: "commander.optionMissingArgument" });
      }
      /**
       * `Option` does not have a value, and is a mandatory option.
       *
       * @param {Option} option
       * @private
       */
      missingMandatoryOptionValue(option) {
        const message = `error: required option '${option.flags}' not specified`;
        this.error(message, { code: "commander.missingMandatoryOptionValue" });
      }
      /**
       * `Option` conflicts with another option.
       *
       * @param {Option} option
       * @param {Option} conflictingOption
       * @private
       */
      _conflictingOption(option, conflictingOption) {
        const findBestOptionFromValue = (option2) => {
          const optionKey = option2.attributeName();
          const optionValue = this.getOptionValue(optionKey);
          const negativeOption = this.options.find(
            (target) => target.negate && optionKey === target.attributeName()
          );
          const positiveOption = this.options.find(
            (target) => !target.negate && optionKey === target.attributeName()
          );
          if (negativeOption && (negativeOption.presetArg === void 0 && optionValue === false || negativeOption.presetArg !== void 0 && optionValue === negativeOption.presetArg)) {
            return negativeOption;
          }
          return positiveOption || option2;
        };
        const getErrorMessage = (option2) => {
          const bestOption = findBestOptionFromValue(option2);
          const optionKey = bestOption.attributeName();
          const source = this.getOptionValueSource(optionKey);
          if (source === "env") {
            return `environment variable '${bestOption.envVar}'`;
          }
          return `option '${bestOption.flags}'`;
        };
        const message = `error: ${getErrorMessage(option)} cannot be used with ${getErrorMessage(conflictingOption)}`;
        this.error(message, { code: "commander.conflictingOption" });
      }
      /**
       * Unknown option `flag`.
       *
       * @param {string} flag
       * @private
       */
      unknownOption(flag) {
        if (this._allowUnknownOption) return;
        let suggestion = "";
        if (flag.startsWith("--") && this._showSuggestionAfterError) {
          let candidateFlags = [];
          let command = this;
          do {
            const moreFlags = command.createHelp().visibleOptions(command).filter((option) => option.long).map((option) => option.long);
            candidateFlags = candidateFlags.concat(moreFlags);
            command = command.parent;
          } while (command && !command._enablePositionalOptions);
          suggestion = suggestSimilar(flag, candidateFlags);
        }
        const message = `error: unknown option '${flag}'${suggestion}`;
        this.error(message, { code: "commander.unknownOption" });
      }
      /**
       * Excess arguments, more than expected.
       *
       * @param {string[]} receivedArgs
       * @private
       */
      _excessArguments(receivedArgs) {
        if (this._allowExcessArguments) return;
        const expected = this.registeredArguments.length;
        const s = expected === 1 ? "" : "s";
        const forSubcommand = this.parent ? ` for '${this.name()}'` : "";
        const message = `error: too many arguments${forSubcommand}. Expected ${expected} argument${s} but got ${receivedArgs.length}.`;
        this.error(message, { code: "commander.excessArguments" });
      }
      /**
       * Unknown command.
       *
       * @private
       */
      unknownCommand() {
        const unknownName = this.args[0];
        let suggestion = "";
        if (this._showSuggestionAfterError) {
          const candidateNames = [];
          this.createHelp().visibleCommands(this).forEach((command) => {
            candidateNames.push(command.name());
            if (command.alias()) candidateNames.push(command.alias());
          });
          suggestion = suggestSimilar(unknownName, candidateNames);
        }
        const message = `error: unknown command '${unknownName}'${suggestion}`;
        this.error(message, { code: "commander.unknownCommand" });
      }
      /**
       * Get or set the program version.
       *
       * This method auto-registers the "-V, --version" option which will print the version number.
       *
       * You can optionally supply the flags and description to override the defaults.
       *
       * @param {string} [str]
       * @param {string} [flags]
       * @param {string} [description]
       * @return {(this | string | undefined)} `this` command for chaining, or version string if no arguments
       */
      version(str, flags, description) {
        if (str === void 0) return this._version;
        this._version = str;
        flags = flags || "-V, --version";
        description = description || "output the version number";
        const versionOption = this.createOption(flags, description);
        this._versionOptionName = versionOption.attributeName();
        this._registerOption(versionOption);
        this.on("option:" + versionOption.name(), () => {
          this._outputConfiguration.writeOut(`${str}
`);
          this._exit(0, "commander.version", str);
        });
        return this;
      }
      /**
       * Set the description.
       *
       * @param {string} [str]
       * @param {object} [argsDescription]
       * @return {(string|Command)}
       */
      description(str, argsDescription) {
        if (str === void 0 && argsDescription === void 0)
          return this._description;
        this._description = str;
        if (argsDescription) {
          this._argsDescription = argsDescription;
        }
        return this;
      }
      /**
       * Set the summary. Used when listed as subcommand of parent.
       *
       * @param {string} [str]
       * @return {(string|Command)}
       */
      summary(str) {
        if (str === void 0) return this._summary;
        this._summary = str;
        return this;
      }
      /**
       * Set an alias for the command.
       *
       * You may call more than once to add multiple aliases. Only the first alias is shown in the auto-generated help.
       *
       * @param {string} [alias]
       * @return {(string|Command)}
       */
      alias(alias) {
        if (alias === void 0) return this._aliases[0];
        let command = this;
        if (this.commands.length !== 0 && this.commands[this.commands.length - 1]._executableHandler) {
          command = this.commands[this.commands.length - 1];
        }
        if (alias === command._name)
          throw new Error("Command alias can't be the same as its name");
        const matchingCommand = this.parent?._findCommand(alias);
        if (matchingCommand) {
          const existingCmd = [matchingCommand.name()].concat(matchingCommand.aliases()).join("|");
          throw new Error(
            `cannot add alias '${alias}' to command '${this.name()}' as already have command '${existingCmd}'`
          );
        }
        command._aliases.push(alias);
        return this;
      }
      /**
       * Set aliases for the command.
       *
       * Only the first alias is shown in the auto-generated help.
       *
       * @param {string[]} [aliases]
       * @return {(string[]|Command)}
       */
      aliases(aliases) {
        if (aliases === void 0) return this._aliases;
        aliases.forEach((alias) => this.alias(alias));
        return this;
      }
      /**
       * Set / get the command usage `str`.
       *
       * @param {string} [str]
       * @return {(string|Command)}
       */
      usage(str) {
        if (str === void 0) {
          if (this._usage) return this._usage;
          const args = this.registeredArguments.map((arg) => {
            return humanReadableArgName(arg);
          });
          return [].concat(
            this.options.length || this._helpOption !== null ? "[options]" : [],
            this.commands.length ? "[command]" : [],
            this.registeredArguments.length ? args : []
          ).join(" ");
        }
        this._usage = str;
        return this;
      }
      /**
       * Get or set the name of the command.
       *
       * @param {string} [str]
       * @return {(string|Command)}
       */
      name(str) {
        if (str === void 0) return this._name;
        this._name = str;
        return this;
      }
      /**
       * Set the name of the command from script filename, such as process.argv[1],
       * or require.main.filename, or __filename.
       *
       * (Used internally and public although not documented in README.)
       *
       * @example
       * program.nameFromFilename(require.main.filename);
       *
       * @param {string} filename
       * @return {Command}
       */
      nameFromFilename(filename) {
        this._name = path.basename(filename, path.extname(filename));
        return this;
      }
      /**
       * Get or set the directory for searching for executable subcommands of this command.
       *
       * @example
       * program.executableDir(__dirname);
       * // or
       * program.executableDir('subcommands');
       *
       * @param {string} [path]
       * @return {(string|null|Command)}
       */
      executableDir(path2) {
        if (path2 === void 0) return this._executableDir;
        this._executableDir = path2;
        return this;
      }
      /**
       * Return program help documentation.
       *
       * @param {{ error: boolean }} [contextOptions] - pass {error:true} to wrap for stderr instead of stdout
       * @return {string}
       */
      helpInformation(contextOptions) {
        const helper = this.createHelp();
        const context = this._getOutputContext(contextOptions);
        helper.prepareContext({
          error: context.error,
          helpWidth: context.helpWidth,
          outputHasColors: context.hasColors
        });
        const text = helper.formatHelp(this, helper);
        if (context.hasColors) return text;
        return this._outputConfiguration.stripColor(text);
      }
      /**
       * @typedef HelpContext
       * @type {object}
       * @property {boolean} error
       * @property {number} helpWidth
       * @property {boolean} hasColors
       * @property {function} write - includes stripColor if needed
       *
       * @returns {HelpContext}
       * @private
       */
      _getOutputContext(contextOptions) {
        contextOptions = contextOptions || {};
        const error = !!contextOptions.error;
        let baseWrite;
        let hasColors;
        let helpWidth;
        if (error) {
          baseWrite = (str) => this._outputConfiguration.writeErr(str);
          hasColors = this._outputConfiguration.getErrHasColors();
          helpWidth = this._outputConfiguration.getErrHelpWidth();
        } else {
          baseWrite = (str) => this._outputConfiguration.writeOut(str);
          hasColors = this._outputConfiguration.getOutHasColors();
          helpWidth = this._outputConfiguration.getOutHelpWidth();
        }
        const write = (str) => {
          if (!hasColors) str = this._outputConfiguration.stripColor(str);
          return baseWrite(str);
        };
        return { error, write, hasColors, helpWidth };
      }
      /**
       * Output help information for this command.
       *
       * Outputs built-in help, and custom text added using `.addHelpText()`.
       *
       * @param {{ error: boolean } | Function} [contextOptions] - pass {error:true} to write to stderr instead of stdout
       */
      outputHelp(contextOptions) {
        let deprecatedCallback;
        if (typeof contextOptions === "function") {
          deprecatedCallback = contextOptions;
          contextOptions = void 0;
        }
        const outputContext = this._getOutputContext(contextOptions);
        const eventContext = {
          error: outputContext.error,
          write: outputContext.write,
          command: this
        };
        this._getCommandAndAncestors().reverse().forEach((command) => command.emit("beforeAllHelp", eventContext));
        this.emit("beforeHelp", eventContext);
        let helpInformation = this.helpInformation({ error: outputContext.error });
        if (deprecatedCallback) {
          helpInformation = deprecatedCallback(helpInformation);
          if (typeof helpInformation !== "string" && !Buffer.isBuffer(helpInformation)) {
            throw new Error("outputHelp callback must return a string or a Buffer");
          }
        }
        outputContext.write(helpInformation);
        if (this._getHelpOption()?.long) {
          this.emit(this._getHelpOption().long);
        }
        this.emit("afterHelp", eventContext);
        this._getCommandAndAncestors().forEach(
          (command) => command.emit("afterAllHelp", eventContext)
        );
      }
      /**
       * You can pass in flags and a description to customise the built-in help option.
       * Pass in false to disable the built-in help option.
       *
       * @example
       * program.helpOption('-?, --help' 'show help'); // customise
       * program.helpOption(false); // disable
       *
       * @param {(string | boolean)} flags
       * @param {string} [description]
       * @return {Command} `this` command for chaining
       */
      helpOption(flags, description) {
        if (typeof flags === "boolean") {
          if (flags) {
            this._helpOption = this._helpOption ?? void 0;
          } else {
            this._helpOption = null;
          }
          return this;
        }
        flags = flags ?? "-h, --help";
        description = description ?? "display help for command";
        this._helpOption = this.createOption(flags, description);
        return this;
      }
      /**
       * Lazy create help option.
       * Returns null if has been disabled with .helpOption(false).
       *
       * @returns {(Option | null)} the help option
       * @package
       */
      _getHelpOption() {
        if (this._helpOption === void 0) {
          this.helpOption(void 0, void 0);
        }
        return this._helpOption;
      }
      /**
       * Supply your own option to use for the built-in help option.
       * This is an alternative to using helpOption() to customise the flags and description etc.
       *
       * @param {Option} option
       * @return {Command} `this` command for chaining
       */
      addHelpOption(option) {
        this._helpOption = option;
        return this;
      }
      /**
       * Output help information and exit.
       *
       * Outputs built-in help, and custom text added using `.addHelpText()`.
       *
       * @param {{ error: boolean }} [contextOptions] - pass {error:true} to write to stderr instead of stdout
       */
      help(contextOptions) {
        this.outputHelp(contextOptions);
        let exitCode = Number(process2.exitCode ?? 0);
        if (exitCode === 0 && contextOptions && typeof contextOptions !== "function" && contextOptions.error) {
          exitCode = 1;
        }
        this._exit(exitCode, "commander.help", "(outputHelp)");
      }
      /**
       * // Do a little typing to coordinate emit and listener for the help text events.
       * @typedef HelpTextEventContext
       * @type {object}
       * @property {boolean} error
       * @property {Command} command
       * @property {function} write
       */
      /**
       * Add additional text to be displayed with the built-in help.
       *
       * Position is 'before' or 'after' to affect just this command,
       * and 'beforeAll' or 'afterAll' to affect this command and all its subcommands.
       *
       * @param {string} position - before or after built-in help
       * @param {(string | Function)} text - string to add, or a function returning a string
       * @return {Command} `this` command for chaining
       */
      addHelpText(position, text) {
        const allowedValues = ["beforeAll", "before", "after", "afterAll"];
        if (!allowedValues.includes(position)) {
          throw new Error(`Unexpected value for position to addHelpText.
Expecting one of '${allowedValues.join("', '")}'`);
        }
        const helpEvent = `${position}Help`;
        this.on(helpEvent, (context) => {
          let helpStr;
          if (typeof text === "function") {
            helpStr = text({ error: context.error, command: context.command });
          } else {
            helpStr = text;
          }
          if (helpStr) {
            context.write(`${helpStr}
`);
          }
        });
        return this;
      }
      /**
       * Output help information if help flags specified
       *
       * @param {Array} args - array of options to search for help flags
       * @private
       */
      _outputHelpIfRequested(args) {
        const helpOption = this._getHelpOption();
        const helpRequested = helpOption && args.find((arg) => helpOption.is(arg));
        if (helpRequested) {
          this.outputHelp();
          this._exit(0, "commander.helpDisplayed", "(outputHelp)");
        }
      }
    };
    function incrementNodeInspectorPort(args) {
      return args.map((arg) => {
        if (!arg.startsWith("--inspect")) {
          return arg;
        }
        let debugOption;
        let debugHost = "127.0.0.1";
        let debugPort = "9229";
        let match;
        if ((match = arg.match(/^(--inspect(-brk)?)$/)) !== null) {
          debugOption = match[1];
        } else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+)$/)) !== null) {
          debugOption = match[1];
          if (/^\d+$/.test(match[3])) {
            debugPort = match[3];
          } else {
            debugHost = match[3];
          }
        } else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+):(\d+)$/)) !== null) {
          debugOption = match[1];
          debugHost = match[3];
          debugPort = match[4];
        }
        if (debugOption && debugPort !== "0") {
          return `${debugOption}=${debugHost}:${parseInt(debugPort) + 1}`;
        }
        return arg;
      });
    }
    function useColor() {
      if (process2.env.NO_COLOR || process2.env.FORCE_COLOR === "0" || process2.env.FORCE_COLOR === "false")
        return false;
      if (process2.env.FORCE_COLOR || process2.env.CLICOLOR_FORCE !== void 0)
        return true;
      return void 0;
    }
    exports.Command = Command2;
    exports.useColor = useColor;
  }
});

// node_modules/commander/index.js
var require_commander = __commonJS({
  "node_modules/commander/index.js"(exports) {
    "use strict";
    var { Argument: Argument2 } = require_argument();
    var { Command: Command2 } = require_command();
    var { CommanderError: CommanderError2, InvalidArgumentError: InvalidArgumentError2 } = require_error();
    var { Help: Help2 } = require_help();
    var { Option: Option2 } = require_option();
    exports.program = new Command2();
    exports.createCommand = (name) => new Command2(name);
    exports.createOption = (flags, description) => new Option2(flags, description);
    exports.createArgument = (name, description) => new Argument2(name, description);
    exports.Command = Command2;
    exports.Option = Option2;
    exports.Argument = Argument2;
    exports.Help = Help2;
    exports.CommanderError = CommanderError2;
    exports.InvalidArgumentError = InvalidArgumentError2;
    exports.InvalidOptionArgumentError = InvalidArgumentError2;
  }
});

// src/cli.ts
import { readdirSync as readdirSync3, readFileSync as readFileSync3, realpathSync, writeFileSync as writeFileSync2 } from "fs";
import { join as join4, relative as relative2, resolve as resolve2, sep as sep2 } from "path";
import { pathToFileURL as pathToFileURL2 } from "url";

// node_modules/commander/esm.mjs
var import_index = __toESM(require_commander(), 1);
var {
  program,
  createCommand,
  createArgument,
  createOption,
  CommanderError,
  InvalidArgumentError,
  InvalidOptionArgumentError,
  // deprecated old name
  Command,
  Argument,
  Option,
  Help
} = import_index.default;

// src/baseline.ts
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
function createBaseline(violations, standard) {
  const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const entries = /* @__PURE__ */ new Map();
  for (const { fingerprint, ruleId, route, selector, wcagCriterion } of violations) {
    if (entries.has(fingerprint)) continue;
    entries.set(fingerprint, { fingerprint, ruleId, route, selector, wcagCriterion, recordedAt: generatedAt });
  }
  return { schemaVersion: "1.0", standard, generatedAt, entries: [...entries.values()] };
}
function isBaselineEntry(value) {
  if (typeof value !== "object" || value === null) return false;
  const entry = value;
  return typeof entry.fingerprint === "string" && entry.fingerprint.length > 0 && typeof entry.ruleId === "string" && typeof entry.route === "string" && typeof entry.selector === "string" && typeof entry.wcagCriterion === "string" && typeof entry.recordedAt === "string";
}
function isBaseline(value) {
  if (typeof value !== "object" || value === null) return false;
  const { schemaVersion, standard, generatedAt, entries } = value;
  return schemaVersion === "1.0" && (standard === "wcag21aa" || standard === "wcag22aa" || standard === "en301549") && typeof generatedAt === "string" && Array.isArray(entries) && entries.every(isBaselineEntry);
}
function readBaseline(filePath) {
  const baseline = JSON.parse(readFileSync(filePath, "utf8"));
  if (!isBaseline(baseline)) {
    throw new Error(`Invalid accessibility baseline at ${filePath}`);
  }
  return baseline;
}
function writeBaseline(filePath, baseline) {
  const directory = mkdtempSync(join(dirname(filePath), ".a11y-baseline-"));
  try {
    const pendingFile = join(directory, "baseline.json");
    writeFileSync(pendingFile, `${JSON.stringify(baseline, null, 2)}
`, "utf8");
    renameSync(pendingFile, filePath);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
function diffAgainstBaseline(violations, baseline) {
  const tracked = new Set(baseline.entries.map(({ fingerprint }) => fingerprint));
  const current = /* @__PURE__ */ new Set();
  const newViolations = [];
  const existingViolations = [];
  for (const violation of violations) {
    current.add(violation.fingerprint);
    const group = tracked.has(violation.fingerprint) ? existingViolations : newViolations;
    group.push(violation);
  }
  const fixedEntries = baseline.entries.filter(({ fingerprint }) => !current.has(fingerprint));
  return { newViolations, existingViolations, fixedEntries };
}

// src/evidence.ts
var AUTOMATED_COVERAGE_DISCLAIMER = {
  automatedCoveragePercent: 57,
  automatedCriteriaCount: 16,
  totalCriteriaCount: 50
};
var MANUAL_WCAG22_CHECKLIST = [
  {
    criterion: "1.2.1",
    en301549: "9.1.2.1",
    title: "Prerecorded audio-only and video-only",
    verificationMethod: "Compare transcripts or equivalent alternatives with the original content, including relevant sounds and visual details."
  },
  {
    criterion: "1.2.2",
    en301549: "9.1.2.2",
    title: "Prerecorded captions",
    verificationMethod: "Play prerecorded media and verify caption accuracy, timing, speaker identification, and meaningful sounds."
  },
  {
    criterion: "1.2.4",
    en301549: "9.1.2.4",
    title: "Live captions",
    verificationMethod: "Join live media and confirm that captions convey the spoken content and relevant sounds in time to follow along."
  },
  {
    criterion: "2.1.1",
    en301549: "9.2.1.1",
    title: "Keyboard navigation",
    verificationMethod: "With the mouse set aside, complete representative tasks using Tab, Shift+Tab, Enter, Space, and arrow keys as appropriate."
  },
  {
    criterion: "2.1.2",
    en301549: "9.2.1.2",
    title: "No keyboard trap",
    verificationMethod: "Enter and leave widgets and dialogs using the keyboard. Verify that custom exit commands are explained."
  },
  {
    criterion: "2.4.3",
    en301549: "9.2.4.3",
    title: "Focus order",
    verificationMethod: "Tab through each route and interactive state. Verify that the order preserves meaning and focus returns appropriately when a dialog closes."
  },
  {
    criterion: "2.4.7",
    en301549: "9.2.4.7",
    title: "Visible focus",
    verificationMethod: "Verify that a visible indicator identifies the focused control as you navigate by keyboard."
  },
  {
    criterion: "2.4.11",
    en301549: "9.2.4.11",
    title: "Focus not obscured (minimum)",
    verificationMethod: "At representative viewport sizes, open overlays and confirm that author-created content never fully hides the focused control."
  },
  {
    criterion: "3.3.2",
    en301549: "9.3.3.2",
    title: "Labels and instructions",
    verificationMethod: "Use forms to verify that labels, required fields, and input formats are clear before entering data."
  },
  {
    criterion: "3.3.8",
    en301549: "9.3.3.8",
    title: "Accessible authentication (minimum)",
    verificationMethod: "Complete sign-in and recovery with a password manager and pasted codes. Check for an allowed alternative or assistance wherever authentication requires a cognitive test."
  },
  {
    criterion: "4.1.2",
    en301549: "9.4.1.2",
    title: "Screen-reader control announcements",
    verificationMethod: "Use a screen reader with a supported browser and verify that each control announces its name, role, value, and state as it changes."
  },
  {
    criterion: "4.1.3",
    en301549: "9.4.1.3",
    title: "Screen-reader status announcements",
    verificationMethod: "Trigger status updates such as form feedback or search results and verify that the screen reader announces them without moving focus."
  }
];
var standards = {
  wcag21aa: "WCAG 2.1 AA",
  wcag22aa: "WCAG 2.2 AA",
  en301549: "EN 301 549"
};
var coverage = AUTOMATED_COVERAGE_DISCLAIMER;
var coverageCaveat = `Automated checks cover ${coverage.automatedCriteriaCount} of ${coverage.totalCriteriaCount} WCAG 2.2 criteria tracked by a11ygate. axe-core reports finding ~${coverage.automatedCoveragePercent}% of WCAG issues on average. The remaining criteria and checks require manual verification.`;
function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function sourceLine(component) {
  const line = component?.line;
  return line !== void 0 && Number.isSafeInteger(line) && line > 0 ? line : void 0;
}
function componentReference(component) {
  const line = sourceLine(component);
  const path = component?.filePath && (line ? `${component.filePath}:${line}` : component.filePath);
  const testId = component?.testId && `testId ${component.testId}`;
  return [path, testId].filter(Boolean).join(" \xB7 ") || component?.componentName;
}
function generateEvidenceHtml(report) {
  const date = escapeHtml(report.timestampUtc);
  const standard = escapeHtml(standards[report.standard]);
  const routeList = report.routes.map((route) => `<li><code>${escapeHtml(route)}</code></li>`).join("\n");
  const badge = (status) => `<span class="badge ${status.toLowerCase()}">${status}</span>`;
  const newFingerprints = new Set(report.diff?.newViolations.map(({ fingerprint }) => fingerprint));
  const existingFingerprints = new Set(report.diff?.existingViolations.map(({ fingerprint }) => fingerprint));
  const violationRows = report.violations.map((violation) => {
    const { fingerprint, ruleId, wcagCriterion, en301549Clause, impact, route, selector, htmlSnippet, message } = violation;
    let status = "\u2014";
    if (newFingerprints.has(fingerprint)) status = badge("NEW");
    else if (existingFingerprints.has(fingerprint)) status = badge("EXISTING");
    return `<tr>
  <td>${status}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)} \xB7 EN ${escapeHtml(en301549Clause)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td><code>${escapeHtml(componentReference(violation.component) ?? "\u2014")}</code></td>
  <td>${escapeHtml(impact)} \xB7 ${escapeHtml(message)}<pre><code>${escapeHtml(htmlSnippet)}</code></pre></td>
</tr>`;
  });
  const fixedRows = report.diff?.fixedEntries.map(({ ruleId, wcagCriterion, route, selector }) => `<tr>
  <td>${badge("FIXED")}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td>\u2014</td>
  <td>Previously recorded finding absent from this audit.</td>
</tr>`) ?? [];
  const rows = [...violationRows, ...fixedRows].join("\n");
  const checklist = MANUAL_WCAG22_CHECKLIST.map(({ criterion, en301549, title, verificationMethod }) => `<li>
  <label><input type="checkbox"> <strong>${escapeHtml(title)}</strong> (WCAG ${escapeHtml(criterion)} \xB7 EN ${escapeHtml(en301549)})</label>
  <div>${escapeHtml(verificationMethod)}</div>
</li>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>a11ygate Evidence Pack</title>
<style>
  body { margin: 2rem auto; padding: 0 1rem; max-width: 76rem; font: 1rem/1.5 system-ui, sans-serif; color: #17212b; }
  dt { font-weight: 700; }
  dd { margin: 0 0 .5rem; overflow-wrap: anywhere; }
  .table { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: .5rem; border: 1px solid #6c7782; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  pre { margin: .25rem 0 0; white-space: pre-wrap; }
  .badge { display: inline-block; padding: .1rem .35rem; border: 1px solid; border-radius: .25rem; font-weight: 700; }
  .new { color: #99252b; }
  .existing { color: #624800; }
  .fixed { color: #17613c; }
  .checklist { list-style: none; padding: 0; }
  .checklist li { margin-block: .75rem; break-inside: avoid; }
  @media print {
    body { margin: 0; padding: 0; max-width: none; font-size: 10pt; color: black; }
    .table { overflow: visible; }
    tr { break-inside: avoid; }
    .badge { color: black; }
  }
</style>
</head>
<body>
<main>
<h1>a11ygate Evidence Pack</h1>
<dl>
  <dt>Tool version</dt><dd>${escapeHtml(report.toolVersion)}</dd>
  <dt>Audit date (UTC)</dt><dd><time datetime="${date}">${date}</time></dd>
  <dt>Standards reference</dt><dd>WCAG 2.2 AA / EN 301 549</dd>
  <dt>Audit standard</dt><dd>${standard}</dd>
  <dt>Base URL</dt><dd>${escapeHtml(report.baseUrl)}</dd>
</dl>
<h2>Routes audited</h2>
${routeList ? `<ul>
${routeList}
</ul>` : "<p>No audited routes recorded.</p>"}
<p>${coverageCaveat}</p>
<h2>Automated findings</h2>
${report.diff ? "" : "<p>Baseline comparison unavailable.</p>"}
${rows ? `<div class="table" role="region" aria-label="Automated findings table" tabindex="0">
<table>
<thead><tr><th scope="col">Baseline</th><th scope="col">Rule and criteria</th><th scope="col">Route and selector</th><th scope="col">Component</th><th scope="col">Finding</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>` : "<p>No automated violations reported.</p>"}
<h2>Manual keyboard and screen-reader verification checklist</h2>
<p>Verify the applicable criteria on the audited routes and record the browser, assistive technology, and outcome for each check. Continue manual review for any applicable criteria outside this checklist.</p>
<ul class="checklist">
${checklist}
</ul>
</main>
</body>
</html>`;
}
function markdownText(value) {
  return escapeHtml(value.replace(/\s+/g, " ").trim()).replace(/[\\`*_{}\[\]()!|]/g, "\\$&");
}
function generateVpatEn301549Markdown(report, productName) {
  const criteria = /* @__PURE__ */ new Map();
  for (const { wcagCriterion, en301549Clause } of report.violations) {
    const result = criteria.get(wcagCriterion);
    if (result) result.findings++;
    else criteria.set(wcagCriterion, { clause: en301549Clause, findings: 1 });
  }
  for (const { criterion, en301549, title, verificationMethod } of MANUAL_WCAG22_CHECKLIST) {
    const result = criteria.get(criterion) ?? { clause: en301549, findings: 0 };
    result.method = `${title}. ${verificationMethod}`;
    criteria.set(criterion, result);
  }
  const rows = [...criteria].sort(([left], [right]) => left.localeCompare(right, "en", { numeric: true })).map(([criterion, { clause, findings, method }]) => {
    const result = findings ? `Automated fail (${findings} reported)` : "No automated failures recorded";
    const remarks = method ?? "Verify this criterion on the applicable routes and record the outcome.";
    return `| ${markdownText(clause)} | ${markdownText(criterion)} | ${result} | Manual review required | ${markdownText(remarks)} |`;
  });
  let auditOutcome = "No audited routes or automated violations recorded.";
  if (report.violations.length) auditOutcome = `Automated fail (${report.violations.length} violations reported).`;
  else if (report.routes.length) auditOutcome = "Automated pass (no violations reported on the audited routes).";
  const routes = report.routes.map(markdownText).join(", ");
  return [
    "# VPAT 2.5 / EN 301 549 V4.1.1",
    "",
    "## Draft Accessibility Conformance Report",
    "",
    `- **Product** \u2014 ${markdownText(productName)}`,
    `- **Evaluation date (UTC)** \u2014 ${markdownText(report.timestampUtc)}`,
    `- **Evaluation method** \u2014 a11ygate ${markdownText(report.toolVersion)} using the ${standards[report.standard]} profile`,
    `- **Audited routes** \u2014 ${routes || "None recorded"}`,
    `- **Automated audit outcome** \u2014 ${auditOutcome}`,
    "",
    coverageCaveat,
    "",
    "## Chapter 9 \u2014 Web",
    "",
    "Complete the manual review for each applicable criterion and enter a VPAT conformance level. Review applicable clauses outside this table before publishing.",
    "",
    "| EN 301 549 clause | WCAG criterion | Automated result | Conformance level | Remarks and explanations |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    ""
  ].join("\n");
}
function artifactUri(filePath) {
  const path = filePath.replaceAll("\\", "/");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  if (/^[A-Za-z]:\//.test(path)) return `file:///${path.slice(0, 2)}${encoded.slice(4)}`;
  if (path.startsWith("//")) return `file:${encoded}`;
  if (path.startsWith("/")) return `file://${encoded}`;
  return encoded;
}
function sarifLevel(impact) {
  return impact === "critical" || impact === "serious" ? "error" : "warning";
}
function generateSarifReport(report) {
  const ruleIndexes = /* @__PURE__ */ new Map();
  const rules = [];
  const results = [];
  for (const violation of report.violations) {
    const { ruleId, wcagCriterion, en301549Clause, impact, fingerprint, message, helpUrl, route, selector, component } = violation;
    const level = sarifLevel(impact);
    let ruleIndex = ruleIndexes.get(ruleId);
    if (ruleIndex === void 0) {
      ruleIndex = rules.length;
      ruleIndexes.set(ruleId, ruleIndex);
      rules.push({
        id: ruleId,
        shortDescription: { text: ruleId },
        fullDescription: { text: `WCAG ${wcagCriterion} / EN 301 549 ${en301549Clause}` },
        ...URL.canParse(helpUrl) ? { helpUri: new URL(helpUrl).href } : {},
        properties: { wcagCriterion, en301549Clause }
      });
    }
    const line = sourceLine(component);
    const locations = component?.filePath ? [{
      physicalLocation: {
        artifactLocation: { uri: artifactUri(component.filePath) },
        ...line === void 0 ? {} : { region: { startLine: line } }
      }
    }] : void 0;
    results.push({
      ruleId,
      ruleIndex,
      level,
      message: { text: message },
      ...locations ? { locations } : {},
      partialFingerprints: { a11ygateFingerprint: fingerprint },
      properties: { route, selector, ...component?.testId ? { testId: component.testId } : {} }
    });
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: { name: "a11ygate", version: report.toolVersion, rules } },
      results
    }]
  };
}
function generatePrCommentMarkdown(report) {
  const lines = ["## a11ygate accessibility audit", ""];
  const { diff } = report;
  const formatLocation = (ruleId, route, selector, component) => `- ${markdownText(ruleId)} \xB7 ${markdownText(route)} \xB7 ${markdownText(component ?? selector)}`;
  const formatViolation = ({ ruleId, route, selector, component }) => formatLocation(ruleId, route, selector, componentReference(component));
  if (!diff) {
    lines.push(`**${report.violations.length} findings.** Baseline comparison unavailable.`, "", ...report.violations.map(formatViolation));
    return lines.join("\n").trimEnd();
  }
  const { newViolations, existingViolations, fixedEntries } = diff;
  const outcome = newViolations.length ? "Accessibility gate failed." : "Accessibility gate passed.";
  lines.push(`**${outcome}** New ${newViolations.length} \xB7 Existing ${existingViolations.length} \xB7 Fixed ${fixedEntries.length}`);
  const groups = [
    { title: "New", findings: newViolations.map(formatViolation) },
    { title: "Existing", findings: existingViolations.map(formatViolation) },
    { title: "Fixed", findings: fixedEntries.map(({ ruleId, route, selector }) => formatLocation(ruleId, route, selector)) }
  ];
  for (const { title, findings } of groups) {
    if (findings.length) lines.push("", `### ${title}`, "", ...findings);
  }
  return lines.join("\n");
}

// src/runner.ts
import { execFileSync } from "child_process";
import { existsSync, readdirSync as readdirSync2, statSync } from "fs";
import { homedir } from "os";
import { dirname as dirname2, join as join3, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";

// package.json
var version = "0.1.0";

// src/component_mapper.ts
import { readdirSync, readFileSync as readFileSync2 } from "fs";
import { basename, extname, join as join2, relative, sep } from "path";
var openingTag = /<([a-z][\w.:-]*)(?=[\s/>])/iy;
var closingTag = /<\/([a-z][\w.:-]*)\s*>/iy;
var attributeName = /[^\s=/>"'{}<]+/y;
var voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
var ignoredDirectories = /* @__PURE__ */ new Set([".git", ".next", "node_modules", "dist", "coverage"]);
function skipWhitespace(source, start) {
  while (start < source.length && /\s/.test(source[start])) start++;
  return start;
}
function afterDelimiter(source, delimiter, start) {
  const end = source.indexOf(delimiter, start);
  return end === -1 ? source.length : end + delimiter.length;
}
function afterQuote(source, start, escaped) {
  for (let cursor = start + 1; cursor < source.length; cursor++) {
    if (escaped && source[cursor] === "\\") cursor++;
    else if (source[cursor] === source[start]) return cursor + 1;
  }
  return source.length;
}
function skipCodeToken(source, start) {
  const char = source[start];
  if (char === '"' || char === "'" || char === "`") return afterQuote(source, start, true);
  if (source.startsWith("//", start)) return afterDelimiter(source, "\n", start + 2);
  if (source.startsWith("/*", start)) return afterDelimiter(source, "*/", start + 2);
  return start;
}
function afterExpression(source, start) {
  let depth = 1;
  for (let cursor = start + 1; cursor < source.length; ) {
    const next = skipCodeToken(source, cursor);
    if (next > cursor) {
      cursor = next;
      continue;
    }
    if (source[cursor] === "{") depth++;
    if (source[cursor] === "}" && --depth === 0) return cursor + 1;
    cursor++;
  }
  return source.length;
}
function literalExpression(value) {
  const literal = value.trim();
  if (!/^["'`]/.test(literal) || afterQuote(literal, 0, true) !== literal.length) return void 0;
  if (literal.length < 2 || literal[0] !== literal.at(-1)) return void 0;
  if (literal.startsWith("`") && literal.includes("${")) return void 0;
  return literal.slice(1, -1).replace(/\\(["'`\\])/g, "$1");
}
function readOpeningTag(source, start, jsx) {
  openingTag.lastIndex = start;
  const name = openingTag.exec(source)?.[1];
  if (!name) return void 0;
  const attributes = /* @__PURE__ */ new Map();
  let cursor = openingTag.lastIndex;
  while (cursor < source.length) {
    cursor = skipWhitespace(source, cursor);
    const selfClosing = source.startsWith("/>", cursor);
    if (selfClosing || source[cursor] === ">") {
      return { name, start, end: cursor + (selfClosing ? 2 : 1), selfClosing, attributes, hasText: false };
    }
    if (jsx && source[cursor] === "{") {
      cursor = afterExpression(source, cursor);
      continue;
    }
    attributeName.lastIndex = cursor;
    const attribute = attributeName.exec(source)?.[0];
    if (!attribute) return void 0;
    const offset = cursor;
    cursor = skipWhitespace(source, attributeName.lastIndex);
    let value = "";
    let expression = false;
    if (source[cursor] === "=") {
      cursor = skipWhitespace(source, cursor + 1);
      const startValue = cursor;
      const quote = source[cursor];
      if (quote === '"' || quote === "'") {
        cursor = afterQuote(source, cursor, false);
        value = source.slice(startValue + 1, cursor - 1);
      } else if (jsx && quote === "{") {
        cursor = afterExpression(source, cursor);
        value = source.slice(startValue + 1, cursor - 1);
        expression = true;
      } else if (!jsx) {
        const unquoted = /^[^\s"'=<>`]+/.exec(source.slice(cursor))?.[0];
        if (!unquoted) return void 0;
        value = unquoted;
        cursor += unquoted.length;
      } else {
        return void 0;
      }
    }
    attributes.set(jsx ? attribute : attribute.toLowerCase(), { value, offset, expression });
  }
  return void 0;
}
function getLiteralMarkupAttribute(tag, name) {
  const attribute = tag.attributes.get(name);
  return attribute?.expression ? literalExpression(attribute.value) : attribute?.value;
}
function markupHandlerCalls(tag, attributeName2, method) {
  const handler = tag.attributes.get(attributeName2)?.value ?? "";
  const call = /\.\s*([\w$]+)\s*(?:\?\.)?\s*\(/y;
  for (let cursor = 0; cursor < handler.length; ) {
    const next = skipCodeToken(handler, cursor);
    if (next > cursor) {
      cursor = next;
      continue;
    }
    call.lastIndex = cursor++;
    if (call.exec(handler)?.[1] === method) return true;
  }
  return false;
}
function scanMarkupOpeningTags(source, jsx) {
  const tags = [];
  function scanCode(start, end, parent) {
    for (let cursor = start; cursor < end; ) {
      const next = skipCodeToken(source, cursor);
      if (next > cursor) cursor = next;
      else if (source[cursor] === "<") cursor = scanElement(cursor, end, parent);
      else cursor++;
    }
  }
  function scanElement(start, end, parent) {
    if (jsx && source.startsWith("<>", start)) return scanChildren(start + 2, end, parent, "");
    const tag = readOpeningTag(source, start, jsx);
    if (!tag) return start + 1;
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const isVoid = voidTags.has(name);
    if (jsx && !tag.selfClosing && !isVoid && !source.includes(`</${name}`, tag.end)) return start + 1;
    tag.parent = parent;
    tags.push(tag);
    for (const attribute of tag.attributes.values()) {
      if (attribute.expression) {
        const valueStart = source.indexOf("{", attribute.offset) + 1;
        scanCode(valueStart, valueStart + attribute.value.length);
      }
    }
    if (tag.selfClosing || isVoid) return tag.end;
    if (name === "script" || name === "style") {
      const close = new RegExp(`</${name}\\s*>`, "ig");
      close.lastIndex = tag.end;
      return close.exec(source) ? close.lastIndex : end;
    }
    const next = scanChildren(tag.end, end, tag, name);
    if (parent && name !== "svg" && tag.hasText) parent.hasText = true;
    return next;
  }
  function scanChildren(start, end, parent, name) {
    for (let cursor = start; cursor < end; ) {
      if (source.startsWith("<!--", cursor)) {
        cursor = afterDelimiter(source, "-->", cursor + 4);
      } else if (name === "" && source.startsWith("</>", cursor)) {
        return cursor + 3;
      } else if (source.startsWith("</", cursor)) {
        closingTag.lastIndex = cursor;
        const closingName = closingTag.exec(source)?.[1];
        if (!closingName) return cursor + 1;
        if (name === (jsx ? closingName : closingName.toLowerCase())) return closingTag.lastIndex;
        if (name !== void 0) return cursor;
        cursor = closingTag.lastIndex;
      } else if (source[cursor] === "<") {
        cursor = scanElement(cursor, end, parent);
      } else if (jsx && source[cursor] === "{") {
        const next = afterExpression(source, cursor);
        const expressionEnd = Math.min(next - 1, end);
        if (parent && literalExpression(source.slice(cursor + 1, expressionEnd))?.trim()) parent.hasText = true;
        scanCode(cursor + 1, expressionEnd, parent);
        cursor = next;
      } else {
        if (parent && /\S/.test(source[cursor])) parent.hasText = true;
        cursor++;
      }
    }
    return end;
  }
  if (jsx) scanCode(0, source.length);
  else scanChildren(0, source.length);
  return tags;
}
function resolveComponentSource(input) {
  const snippet = scanMarkupOpeningTags(input.htmlSnippet, false)[0];
  const snippetAttribute = (name) => snippet && getLiteralMarkupAttribute(snippet, name);
  const selectorAttribute = (name) => {
    const match = new RegExp(`\\[\\s*${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s\\]]+))`, "i").exec(input.selector);
    return match?.[1] ?? match?.[2] ?? match?.[3];
  };
  const testId = input.testId || snippetAttribute("data-testid") || selectorAttribute("data-testid");
  const componentName = input.componentAttr || snippetAttribute("data-component") || selectorAttribute("data-component");
  const hints = input.sourcemapHints;
  for (const key of [input.selector, testId, componentName]) {
    const hint = key && hints && Object.hasOwn(hints, key) ? hints[key] : void 0;
    if (hint) return { ...hint, ...testId ? { testId } : {}, matchedBy: "sourcemap" };
  }
  const sourceFile = snippetAttribute("data-source-file") || selectorAttribute("data-source-file");
  if (componentName || sourceFile) {
    const location = /^(.*?):(\d+)(?::\d+)?$/.exec(sourceFile ?? "");
    const filePath = location?.[1] ?? sourceFile;
    const line = Number(snippetAttribute("data-source-line") || location?.[2]);
    return {
      ...componentName ? { componentName } : {},
      ...filePath ? { filePath } : {},
      ...Number.isSafeInteger(line) && line > 0 ? { line } : {},
      ...testId ? { testId } : {},
      matchedBy: "data-component"
    };
  }
  if (testId) return { testId, matchedBy: "data-testid" };
  const target = input.selector.replace(/\[[^\]]*\]/g, "").trim().split(/[\s>+~]+/).at(-1) ?? "";
  const selectorName = /[#.]([\w-]+)/.exec(target)?.[1] ?? /^[a-z][\w-]*/i.exec(target)?.[0];
  return { ...selectorName ? { componentName: selectorName } : {}, matchedBy: "selector" };
}
function scanWorkspaceComponentIndex(rootDir) {
  const index = /* @__PURE__ */ new Map();
  function visit(directory) {
    const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
    for (const entry of entries) {
      const path = join2(directory, entry.name);
      if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) visit(path);
      if (!entry.isFile() || !/\.[jt]sx$/i.test(entry.name)) continue;
      const source = readFileSync2(path, "utf8");
      const filePath = relative(rootDir, path).split(sep).join("/");
      const defaultComponent = /\bexport\s+default\s+(?:(?:async\s+)?function|class)\s+([A-Z]\w*)/.exec(source)?.[1] ?? basename(path, extname(path));
      const tags = scanMarkupOpeningTags(source, true);
      const componentNames = /* @__PURE__ */ new Map();
      for (const tag of tags) {
        const name = getLiteralMarkupAttribute(tag, "data-component") || tag.parent && componentNames.get(tag.parent) || defaultComponent;
        componentNames.set(tag, name);
        for (const attribute of ["data-component", "data-testid"]) {
          const value = getLiteralMarkupAttribute(tag, attribute);
          if (!value || index.has(value)) continue;
          const offset = tag.attributes.get(attribute).offset;
          const line = source.slice(0, offset).split(/\r\n|\n|\r/).length;
          index.set(value, { componentName: name, filePath, line });
        }
      }
    }
  }
  visit(rootDir);
  return Object.fromEntries(index);
}

// src/fingerprint.ts
import { createHash } from "crypto";
function computeViolationFingerprint(ruleId, route, selector) {
  return createHash("sha256").update(JSON.stringify([ruleId, route, selector])).digest("hex").slice(0, 16);
}

// src/wcag22_rules.ts
var targetSizeRule = {
  ruleId: "wcag22-target-size",
  wcagCriterion: "2.5.8",
  en301549Clause: "9.2.5.8",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html"
};
var focusNotObscuredRule = {
  ruleId: "wcag22-focus-not-obscured",
  wcagCriterion: "2.4.11",
  en301549Clause: "9.2.4.11",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html"
};
var consistentHelpRule = {
  ruleId: "wcag22-consistent-help",
  wcagCriterion: "3.2.6",
  en301549Clause: "9.3.2.6",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html"
};
var accessibleAuthRule = {
  ruleId: "wcag22-accessible-auth",
  wcagCriterion: "3.3.8",
  en301549Clause: "9.3.3.8",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html"
};
var imageAltRule = {
  ruleId: "image-alt",
  wcagCriterion: "1.1.1",
  en301549Clause: "9.1.1.1",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html"
};
var minimumTargetSize = 24;
function isSmallTarget(width, height) {
  return width !== void 0 && width < minimumTargetSize || height !== void 0 && height < minimumTargetSize;
}
function createViolation(rule, route, sample, message, source = "wcag22-custom") {
  const { selector, html, testId, componentAttr } = sample;
  return {
    ...rule,
    fingerprint: computeViolationFingerprint(rule.ruleId, route, selector),
    source,
    route,
    selector,
    htmlSnippet: html,
    message,
    component: resolveComponentSource({ selector, htmlSnippet: html, testId, componentAttr })
  };
}
function evaluateTargetSize(route, targets) {
  return targets.filter(({ width, height, isInlineTextLink }) => !isInlineTextLink && isSmallTarget(width, height)).map((target) => createViolation(
    targetSizeRule,
    route,
    target,
    `Interactive target measures ${target.width} \xD7 ${target.height} CSS pixels. Use at least 24 \xD7 24 CSS pixels.`
  ));
}
function obscuredFraction({ elementRect, obscuringRects }) {
  if (elementRect.right <= elementRect.left || elementRect.bottom <= elementRect.top) return 0;
  const elementArea = (elementRect.right - elementRect.left) * (elementRect.bottom - elementRect.top);
  const intersections = obscuringRects.map((rect) => ({
    left: Math.max(rect.left, elementRect.left),
    right: Math.min(rect.right, elementRect.right),
    top: Math.max(rect.top, elementRect.top),
    bottom: Math.min(rect.bottom, elementRect.bottom)
  })).filter((rect) => rect.left < rect.right && rect.top < rect.bottom);
  const edges = Array.from(new Set(intersections.flatMap(({ left, right }) => [left, right]))).sort((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < edges.length; i++) {
    const left = edges[i - 1];
    const right = edges[i];
    const intervals = intersections.filter((rect) => rect.left <= left && rect.right >= right).sort((a, b) => a.top - b.top);
    let bottom = elementRect.top;
    for (const interval of intervals) {
      area += (right - left) * Math.max(0, interval.bottom - Math.max(bottom, interval.top));
      bottom = Math.max(bottom, interval.bottom);
    }
  }
  return area / elementArea;
}
function evaluateFocusNotObscured(route, samples) {
  return samples.flatMap((sample) => {
    const fraction = obscuredFraction(sample);
    return fraction >= 0.5 ? [createViolation(
      focusNotObscuredRule,
      route,
      sample,
      `Fixed or sticky content obscures ${Math.round(fraction * 100)}% of the focused element.`
    )] : [];
  });
}
function evaluateConsistentHelp(snapshots) {
  const referenceOrder = /* @__PURE__ */ new Map();
  const violations = [];
  for (const { route, helpControls } of snapshots) {
    const seenLabels = /* @__PURE__ */ new Set();
    const controls = [...helpControls].sort((a, b) => a.orderIndex - b.orderIndex).flatMap((control) => {
      const key = control.label.trim().replace(/\s+/g, " ").toLowerCase();
      if (!key || seenLabels.has(key)) return [];
      seenLabels.add(key);
      return [{ ...control, key }];
    });
    const reportedSelectors = /* @__PURE__ */ new Set();
    for (const [i, first] of controls.entries()) {
      for (const second of controls.slice(i + 1)) {
        if (second.orderIndex === first.orderIndex) continue;
        const key = JSON.stringify([first.key, second.key].sort());
        const reference = referenceOrder.get(key);
        if (!reference) {
          referenceOrder.set(key, { first: first.key, route });
        } else if (reference.route !== route && reference.first !== first.key && !reportedSelectors.has(first.selector)) {
          violations.push(createViolation(
            consistentHelpRule,
            route,
            { selector: first.selector, html: "" },
            `\u201C${first.label}\u201D appears before \u201C${second.label}\u201D here and after it on ${reference.route}.`
          ));
          reportedSelectors.add(first.selector);
        }
      }
    }
  }
  return violations;
}
function evaluateAccessibleAuth(route, controls) {
  return controls.flatMap((control) => {
    const problems = [];
    if (control.blocksPaste) problems.push("blocks paste");
    if (!control.hasAutocomplete) problems.push("omits autocomplete");
    if (control.hasCognitiveTestOnly) problems.push("requires a cognitive test without an alternative");
    if (!problems.length) return [];
    return [createViolation(
      accessibleAuthRule,
      route,
      control,
      `Authentication control ${problems.join(", ")}.`
    )];
  });
}
function explicitButtonSize(tag) {
  const dimensions = {};
  const classes = getLiteralMarkupAttribute(tag, "className") ?? getLiteralMarkupAttribute(tag, "class");
  for (const token of classes?.split(/\s+/) ?? []) {
    const match = /^(w|h|size)-(\d+(?:\.\d+)?|\[(\d+(?:\.\d+)?)px\])$/.exec(token);
    if (!match) continue;
    const pixels = match[3] === void 0 ? Number(match[2]) * 4 : Number(match[3]);
    if (match[1] !== "h") dimensions.width = pixels;
    if (match[1] !== "w") dimensions.height = pixels;
  }
  const style = getLiteralMarkupAttribute(tag, "style");
  if (style !== void 0) {
    for (const declaration of style.split(";")) {
      const property = /^\s*(width|height)\s*:\s*(.*?)\s*$/i.exec(declaration);
      if (!property) continue;
      const length = /^(\d+(?:\.\d+)?)px(?:\s*!important)?$/i.exec(property[2]);
      dimensions[property[1].toLowerCase()] = length ? Number(length[1]) : void 0;
    }
  } else {
    const expression = tag.attributes.get("style")?.value;
    if (expression) {
      for (const match of expression.matchAll(/(?:^|[{,])\s*["']?(width|height)["']?\s*:\s*([^,}]+)/g)) {
        const length = /^(?:(\d+(?:\.\d+)?)|["'](\d+(?:\.\d+)?)px["'])\s*$/.exec(match[2]);
        dimensions[match[1]] = length ? Number(length[1] ?? length[2]) : void 0;
      }
    }
  }
  return dimensions;
}
function selectorForTag(tag, parentSelector, index, jsx) {
  const id = getLiteralMarkupAttribute(tag, "id");
  if (id && /^[a-z_][\w-]*$/i.test(id)) return `#${id}`;
  const testId = getLiteralMarkupAttribute(tag, "data-testid");
  if (testId) {
    const escaped = testId.replace(/["\\\n\r\f]/g, (char) => `\\${char.codePointAt(0).toString(16)} `);
    return `[data-testid="${escaped}"]`;
  }
  const selector = `${jsx ? tag.name : tag.name.toLowerCase()}:nth-of-type(${index})`;
  return parentSelector ? `${parentSelector} > ${selector}` : selector;
}
function evaluateStaticHtmlAndJsx(source, filePath, route = filePath) {
  const jsx = /\.(?:[jt]sx|[cm]?js)$/i.test(filePath);
  const tags = scanMarkupOpeningTags(source, jsx);
  const violations = [];
  const selectors = /* @__PURE__ */ new Map();
  const componentNames = /* @__PURE__ */ new Map();
  const siblingCounts = /* @__PURE__ */ new Map();
  for (const tag of tags) {
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const siblingKey = `${tag.parent?.start ?? -1}:${name}`;
    const index = (siblingCounts.get(siblingKey) ?? 0) + 1;
    siblingCounts.set(siblingKey, index);
    const selector = selectorForTag(tag, tag.parent && selectors.get(tag.parent), index, jsx);
    selectors.set(tag, selector);
    const componentAttr = getLiteralMarkupAttribute(tag, "data-component") || tag.parent && componentNames.get(tag.parent);
    if (componentAttr) componentNames.set(tag, componentAttr);
    let rule;
    let message;
    const role = getLiteralMarkupAttribute(tag, "role");
    const inputType = getLiteralMarkupAttribute(tag, "type")?.toLowerCase();
    if (name === "img" && !tag.attributes.has("alt")) {
      rule = imageAltRule;
      message = "Image is missing an alt attribute.";
    } else if ((name === "button" || role === "button") && !tag.hasText) {
      const { width, height } = explicitButtonSize(tag);
      if (!isSmallTarget(width, height)) continue;
      rule = targetSizeRule;
      message = "Icon button has an explicit dimension below 24 CSS pixels.";
    } else if (name === "input" && inputType === "password" && markupHandlerCalls(tag, jsx ? "onPaste" : "onpaste", "preventDefault")) {
      rule = accessibleAuthRule;
      message = "Password input blocks paste.";
    } else {
      continue;
    }
    const html = source.slice(tag.start, tag.end);
    const testId = getLiteralMarkupAttribute(tag, "data-testid");
    const violation = createViolation(rule, route, { selector, html, testId, componentAttr }, message, "static-jsx");
    const line = source.slice(0, tag.start).split(/\r\n|\n|\r/).length;
    violation.component = { ...violation.component, filePath, line };
    violations.push(violation);
  }
  return violations;
}

// src/runner.ts
var wcag21Tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
function isMissing(error) {
  return error?.code === "ENOENT";
}
function resolveChromiumExecutablePath() {
  const override = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (override) return override;
  const cache = join3(homedir(), ".cache", "ms-playwright");
  if (statSync(cache, { throwIfNoEntry: false })?.isDirectory()) {
    const revisions = readdirSync2(cache);
    const newestFirst = (left, right) => right.localeCompare(left, "en", { numeric: true });
    for (const [prefix, directory, executable] of [
      [/^chromium-\d+$/, /^chrome-linux/, "chrome"],
      [/^chromium_headless_shell-\d+$/, /^chrome-linux/, "headless_shell"],
      [/^chromium_headless_shell-\d+$/, /^chrome-headless-shell-linux/, "chrome-headless-shell"]
    ]) {
      for (const revision of revisions.filter((entry) => prefix.test(entry)).sort(newestFirst)) {
        const location = join3(cache, revision);
        if (!statSync(location, { throwIfNoEntry: false })?.isDirectory()) continue;
        for (const entry of readdirSync2(location).filter((name) => directory.test(name)).sort(newestFirst)) {
          const path = join3(location, entry, executable);
          if (statSync(path, { throwIfNoEntry: false })?.isFile()) return path;
        }
      }
    }
  }
  for (const sysCandidate of [
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium"
  ]) {
    if (statSync(sysCandidate, { throwIfNoEntry: false })?.isFile()) return sysCandidate;
  }
  return void 0;
}
function collectPage(route) {
  const interactiveSelector = [
    "a[href]",
    "area[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    "[contenteditable]:not([contenteditable=false])",
    "[tabindex]",
    "[role~=button]",
    "[role~=link]",
    "[role~=checkbox]",
    "[role~=radio]",
    "[role~=switch]",
    "[role~=tab]",
    "[role~=menuitem]",
    "[role~=option]",
    "[role~=slider]",
    "[role~=combobox]"
  ].join(", ");
  function selectorFor(element) {
    const tag = CSS.escape(element.localName);
    for (const name of ["data-testid", "id", "data-component"]) {
      const value = element.getAttribute(name);
      if (!value) continue;
      const selector = name === "id" ? `#${CSS.escape(value)}` : `[${name}="${CSS.escape(value)}"]`;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
    const parent = element.parentElement;
    if (!parent) return tag;
    const siblings = Array.from(parent.children).filter((sibling) => sibling.localName === element.localName);
    const segment = siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(element) + 1})` : tag;
    return `${selectorFor(parent)} > ${segment}`;
  }
  function elementDetails(element) {
    return {
      selector: selectorFor(element),
      html: element.outerHTML.slice(0, 2e3),
      testId: element.getAttribute("data-testid") ?? void 0,
      componentAttr: element.closest("[data-component]")?.getAttribute("data-component") ?? void 0
    };
  }
  function visible(element) {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }
  function isInlineTextLink(element) {
    return element.matches("a[href], [role~=link]") && Boolean(element.textContent?.trim()) && getComputedStyle(element).display === "inline" && Array.from(element.parentElement?.childNodes ?? []).some((sibling) => {
      if (sibling === element || !sibling.textContent?.trim()) return false;
      return sibling.nodeType === Node.TEXT_NODE || sibling instanceof Element && !sibling.matches(interactiveSelector) && getComputedStyle(sibling).display === "inline";
    });
  }
  function collectFocus() {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement || !visible(focused)) return;
    const { top, bottom, left, right } = focused.getBoundingClientRect();
    const elementRect = { top, bottom, left, right };
    const obscuringRects = [];
    for (const overlay of document.querySelectorAll("*")) {
      if (overlay.contains(focused) || focused.contains(overlay)) continue;
      const { position } = getComputedStyle(overlay);
      if (position !== "fixed" && position !== "sticky" || !visible(overlay)) continue;
      const bounds = overlay.getBoundingClientRect();
      const overlap = {
        top: Math.max(top, bounds.top, 0),
        bottom: Math.min(bottom, bounds.bottom, innerHeight),
        left: Math.max(left, bounds.left, 0),
        right: Math.min(right, bounds.right, innerWidth)
      };
      if (overlap.top >= overlap.bottom || overlap.left >= overlap.right) continue;
      const hit = document.elementFromPoint(
        (overlap.left + overlap.right) / 2,
        (overlap.top + overlap.bottom) / 2
      );
      if (hit && overlay.contains(hit)) obscuringRects.push({ selector: selectorFor(overlay), ...overlap });
    }
    return { ...elementDetails(focused), elementRect, obscuringRects };
  }
  const controls = Array.from(document.querySelectorAll(interactiveSelector)).filter((element) => !element.matches(":disabled") && !element.closest("[inert], [aria-disabled=true]") && visible(element));
  const targets = controls.filter((element) => !element.matches("a:not([href]):not([role]), [tabindex]:not([role]):not(button, input, select, textarea, a, summary, [contenteditable])")).map((element) => {
    const { width, height } = element.getBoundingClientRect();
    return {
      ...elementDetails(element),
      tagName: element.localName,
      width,
      height,
      isInlineTextLink: isInlineTextLink(element)
    };
  });
  const helpControls = [];
  for (const [orderIndex, element] of controls.entries()) {
    const label = (element.getAttribute("aria-label") || element.textContent?.trim() || element.getAttribute("title") || element.getAttribute("value") || "").trim();
    if (/\b(help|support|contact|faq|chat)\b/i.test(label) || element.matches('a[href^="mailto:"], a[href^="tel:"]')) {
      helpControls.push({ label, selector: selectorFor(element), orderIndex });
    }
  }
  function collectAuth() {
    const samples = [];
    for (const element of controls) {
      const autocomplete = element.getAttribute("autocomplete")?.trim().toLowerCase().split(/\s+/) ?? [];
      const isAuthInput = element instanceof HTMLInputElement && (element.type === "password" || autocomplete.some((token) => /^(username|current-password|new-password|one-time-code)$/.test(token)) || /^(text|email|tel)$/.test(element.type) && Boolean(element.form?.querySelector("input[type=password]")));
      const hasCognitiveTestOnly = element.matches('[data-cognitive-test-only="true"]');
      if (!isAuthInput && !hasCognitiveTestOnly) continue;
      let blocksPaste = false;
      if (isAuthInput) {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", autocomplete.includes("one-time-code") ? "123456" : "a11ygate");
        blocksPaste = !element.dispatchEvent(new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData
        }));
      }
      samples.push({
        ...elementDetails(element),
        type: element instanceof HTMLInputElement ? element.type : element.localName,
        blocksPaste,
        hasAutocomplete: !isAuthInput || autocomplete.some(Boolean) && !autocomplete.includes("off"),
        hasCognitiveTestOnly
      });
    }
    return samples;
  }
  const focusableCount = document.querySelectorAll(`${interactiveSelector}, iframe, audio[controls], video[controls]`).length;
  return { targets, helpSnapshot: { route, helpControls }, focusableCount, collectFocus, collectAuth };
}
async function loadPlaywrightRuntime() {
  try {
    const [{ chromium }, { AxeBuilder }] = await Promise.all([
      import("playwright-core"),
      import("@axe-core/playwright")
    ]);
    return { chromium, AxeBuilder };
  } catch (error) {
    const code = error?.code;
    const pkgRoot = resolve(dirname2(fileURLToPath(import.meta.url)), "..");
    const allowBootstrap = process.env.GITHUB_ACTIONS === "true" || process.env.A11YGATE_AUTO_BOOTSTRAP === "1";
    if (code === "ERR_MODULE_NOT_FOUND" && allowBootstrap && existsSync(join3(pkgRoot, "package-lock.json"))) {
      execFileSync("npm", ["ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], {
        cwd: pkgRoot,
        stdio: "pipe",
        timeout: 12e4
      });
      const pwUrl = pathToFileURL(join3(pkgRoot, "node_modules", "playwright-core", "index.mjs")).href;
      const axeUrl = pathToFileURL(join3(pkgRoot, "node_modules", "@axe-core", "playwright", "dist", "index.mjs")).href;
      const [{ chromium }, { AxeBuilder }] = await Promise.all([
        import(pwUrl),
        import(axeUrl)
      ]);
      return { chromium, AxeBuilder };
    }
    throw error;
  }
}
var PlaywrightAuditDriver = class {
  browser;
  async auditRoute({ baseUrl, route, standard, timeoutMs = 3e4 }) {
    const { chromium, AxeBuilder } = await loadPlaywrightRuntime();
    this.browser ??= chromium.launch({
      headless: true,
      executablePath: resolveChromiumExecutablePath(),
      args: process.platform === "linux" ? ["--no-sandbox", "--disable-setuid-sandbox"] : void 0,
      timeout: timeoutMs
    });
    const context = await (await this.browser).newContext();
    let timer;
    const deadline = new Promise((_, reject) => {
      if (timeoutMs > 0) timer = setTimeout(() => reject(new Error(`Audit of ${route} timed out after ${timeoutMs} ms`)), timeoutMs);
    });
    const audit = async () => {
      const page = await context.newPage();
      const url = `${baseUrl.replace(/\/+$/, "")}/${route.replace(/^\/+/, "")}`;
      const response = await page.goto(url, { timeout: timeoutMs });
      if (response && !response.ok()) throw new Error(`Audit of ${route} received HTTP ${response.status()}`);
      const tags = standard === "wcag21aa" ? wcag21Tags : [...wcag21Tags, "wcag22aa"];
      const builder = new AxeBuilder({ page }).withTags(tags);
      if (standard !== "wcag21aa") builder.disableRules(["target-size"]);
      const axe = await builder.analyze();
      const dom = await page.evaluateHandle(collectPage, route);
      const { targets, helpSnapshot, focusableCount } = await page.evaluate(
        ({ targets: targets2, helpSnapshot: helpSnapshot2, focusableCount: focusableCount2 }) => ({ targets: targets2, helpSnapshot: helpSnapshot2, focusableCount: focusableCount2 }),
        dom
      );
      const focusSamples = [];
      const seen = /* @__PURE__ */ new Set();
      for (let index = 0; focusableCount && index <= focusableCount + 1; index++) {
        if (index) await page.keyboard.press("Tab");
        const sample = await page.evaluate(({ collectFocus }) => collectFocus(), dom);
        if (!sample) continue;
        if (seen.has(sample.selector)) break;
        seen.add(sample.selector);
        if (sample.obscuringRects.length) focusSamples.push(sample);
      }
      const authControls = await page.evaluate(({ collectAuth }) => collectAuth(), dom);
      await dom.dispose();
      return { axeViolations: axe.violations, targets, focusSamples, helpSnapshot, authControls };
    };
    try {
      return await Promise.race([audit(), deadline]);
    } finally {
      clearTimeout(timer);
      await context.close();
    }
  }
  async close() {
    const browser = await this.browser?.catch(() => void 0);
    this.browser = void 0;
    await browser?.close();
  }
};
function normalizeAxeViolations(route, violations) {
  return violations.flatMap(({ id, impact, tags, help, helpUrl, nodes }) => {
    const wcag = tags.map((tag) => /^wcag(\d)(\d)(\d+)$/.exec(tag)).find(Boolean);
    const en = tags.map((tag) => /^EN-(9\.\d+\.\d+\.\d+)$/.exec(tag)).find(Boolean)?.[1];
    const wcagCriterion = wcag?.slice(1).join(".") ?? en?.slice(2);
    return nodes.map((node) => {
      const selector = node.target.map((part) => Array.isArray(part) ? part.join(" >>> ") : part).join(" >> ");
      return {
        fingerprint: computeViolationFingerprint(id, route, selector),
        ruleId: id,
        source: "axe-core",
        wcagCriterion: wcagCriterion ?? "Unmapped",
        en301549Clause: en ?? (wcagCriterion ? `9.${wcagCriterion}` : "Unmapped"),
        impact: node.impact ?? impact ?? "moderate",
        route,
        selector,
        htmlSnippet: node.html,
        message: node.failureSummary ? `${help}
${node.failureSummary}` : help,
        helpUrl
      };
    });
  });
}
function createAuditReport(report, baselinePath) {
  const result = {
    ...report,
    ...AUTOMATED_COVERAGE_DISCLAIMER,
    toolVersion: version,
    timestampUtc: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (baselinePath) {
    try {
      result.diff = diffAgainstBaseline(report.violations, readBaseline(baselinePath));
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
  return result;
}
function parseStandard(value) {
  if (value === "wcag21aa" || value === "wcag22aa" || value === "en301549") return value;
  throw new Error(`Unknown standard "${value}". Choose wcag21aa, wcag22aa, or en301549.`);
}
function parseRoutes(value) {
  const routes = value.split(",").map((route) => route.trim()).filter(Boolean);
  if (!routes.length) throw new Error("Provide at least one route.");
  return [...new Set(routes)];
}
async function runAudit({
  baseUrl,
  routes,
  standard,
  workspaceDir,
  baselinePath,
  driver = new PlaywrightAuditDriver(),
  timeoutMs
}) {
  const snapshots = [];
  const findings = [];
  const includeWcag22 = standard !== "wcag21aa";
  try {
    for (const route of routes) {
      const snapshot = await driver.auditRoute({ baseUrl, route, standard, timeoutMs });
      findings.push(...normalizeAxeViolations(route, snapshot.axeViolations));
      if (includeWcag22) {
        snapshots.push(snapshot.helpSnapshot);
        findings.push(
          ...evaluateTargetSize(route, snapshot.targets),
          ...evaluateFocusNotObscured(route, snapshot.focusSamples),
          ...evaluateAccessibleAuth(route, snapshot.authControls)
        );
      }
    }
    if (includeWcag22) findings.push(...evaluateConsistentHelp(snapshots));
  } finally {
    await driver.close?.();
  }
  const sourcemapHints = workspaceDir ? scanWorkspaceComponentIndex(workspaceDir) : void 0;
  const violations = findings.map((violation) => ({
    ...violation,
    component: resolveComponentSource({
      selector: violation.selector,
      htmlSnippet: violation.htmlSnippet,
      testId: violation.component?.testId,
      componentAttr: violation.component?.matchedBy === "data-component" ? violation.component.componentName : void 0,
      sourcemapHints
    })
  }));
  return createAuditReport(
    { baseUrl, routes, standard, violations },
    baselinePath && resolve(workspaceDir ?? process.cwd(), baselinePath)
  );
}

// src/cli.ts
function scanStaticWorkspace(workspace, standard) {
  const ignoredDirectories2 = /* @__PURE__ */ new Set([".git", ".next", "node_modules", "dist", "coverage"]);
  const routes = [];
  const violations = [];
  function visit(directory) {
    const entries = readdirSync3(directory, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name, "en"));
    for (const entry of entries) {
      const path = join4(directory, entry.name);
      if (entry.isDirectory() && !ignoredDirectories2.has(entry.name)) visit(path);
      if (!entry.isFile() || !/\.(?:[jt]sx|[cm]?js|html?)$/i.test(entry.name)) continue;
      const filePath = relative2(workspace, path).split(sep2).join("/");
      routes.push(filePath);
      const findings = evaluateStaticHtmlAndJsx(readFileSync3(path, "utf8"), filePath);
      violations.push(...findings.filter(({ ruleId }) => standard !== "wcag21aa" || !ruleId.startsWith("wcag22-")));
    }
  }
  visit(workspace);
  return { routes, violations };
}
async function check(options) {
  const standard = parseStandard(options.standard);
  const workspaceDir = resolve2(options.workspace);
  const baseline = options.baseline ?? (options.updateBaseline ? "a11y-baseline.json" : void 0);
  const baselinePath = baseline && resolve2(workspaceDir, baseline);
  const comparisonPath = options.updateBaseline ? void 0 : baselinePath;
  const baseUrl = options.url?.trim() ?? "";
  if (!options.staticOnly && !baseUrl) throw new Error("--url is required for a browser audit.");
  const report = options.staticOnly ? createAuditReport({ baseUrl, standard, ...scanStaticWorkspace(workspaceDir, standard) }, comparisonPath) : await runAudit({
    baseUrl,
    standard,
    workspaceDir,
    baselinePath: comparisonPath,
    routes: parseRoutes(options.routes)
  });
  if (options.updateBaseline && baselinePath) {
    const updated = createBaseline(report.violations, standard);
    writeBaseline(baselinePath, updated);
    report.diff = diffAgainstBaseline(report.violations, updated);
  }
  if (options.html) writeFileSync2(options.html, generateEvidenceHtml(report));
  if (options.sarif) writeFileSync2(options.sarif, `${JSON.stringify(generateSarifReport(report), null, 2)}
`);
  if (options.vpat) writeFileSync2(options.vpat, generateVpatEn301549Markdown(report, baseUrl || workspaceDir));
  console.log(generatePrCommentMarkdown(report));
  return (report.diff?.newViolations.length ?? report.violations.length) > 0 ? 1 : 0;
}
async function runCli(argv) {
  const program2 = new Command().name("a11ygate").description("Accessibility audit and baseline gate").exitOverride();
  let exitCode = 0;
  program2.command("check").description("Check a site or workspace for accessibility violations").option("--url <baseUrl>", "Base URL of the site to audit").option("--routes <routes>", "Comma-separated routes", "/").option("--standard <standard>", "wcag21aa, wcag22aa, or en301549", "wcag22aa").option("--baseline <file>", "Baseline JSON path relative to the workspace").option("--update-baseline", "Record findings in the baseline").option("--html <file>", "Write an HTML Evidence Pack").option("--sarif <file>", "Write a SARIF 2.1.0 report").option("--vpat <file>", "Write a draft EN 301 549 VPAT in Markdown").option("--workspace <dir>", "Workspace for source lookup and static checks", ".").option("--static-only", "Scan HTML and JSX source files without launching a browser").action(async (options) => {
    exitCode = await check(options);
  });
  try {
    const from = /(?:^|[/\\])node(?:\.exe)?$/i.test(argv[0] ?? "") ? "node" : "user";
    await program2.parseAsync(argv, { from });
    return exitCode;
  } catch (error) {
    if (error instanceof CommanderError) return error.exitCode;
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL2(realpathSync(process.argv[1])).href) {
  process.exitCode = await runCli(process.argv.slice(2));
}
export {
  runCli
};
