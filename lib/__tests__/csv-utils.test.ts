import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  csvToJson,
  csvToSql,
  csvToTypeScript,
  csvToYaml,
  delimiterLabel,
  detectDelimiter,
  formatCsv,
  parseCsv,
  prettifyCsv,
  uniqueHeaders,
} from "../csv-utils";

describe("detectDelimiter", () => {
  it("detects commas", () => {
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",");
  });

  it("detects semicolons", () => {
    expect(detectDelimiter("a;b;c\n1;2;3")).toBe(";");
  });

  it("detects tabs", () => {
    expect(detectDelimiter("a\tb\tc\n1\t2\t3")).toBe("\t");
  });

  it("detects pipes", () => {
    expect(detectDelimiter("a|b|c\n1|2|3")).toBe("|");
  });

  it("ignores delimiters inside quoted fields", () => {
    expect(detectDelimiter('"a;b";c\n"1;2";3')).toBe(";");
  });

  it("falls back to comma for single-column input", () => {
    expect(detectDelimiter("one\ntwo\nthree")).toBe(",");
  });
});

describe("parseCsv", () => {
  it("splits the header and data rows", () => {
    const parsed = parseCsv("name,age\nAda,36\nGrace,85");
    expect(parsed.header).toEqual(["name", "age"]);
    expect(parsed.rows).toEqual([
      ["Ada", "36"],
      ["Grace", "85"],
    ]);
    expect(parsed.rowCount).toBe(2);
    expect(parsed.columnCount).toBe(2);
    expect(parsed.errors).toEqual([]);
  });

  it("keeps delimiters inside quoted fields", () => {
    const parsed = parseCsv('name,note\nAda,"likes, commas"');
    expect(parsed.rows).toEqual([["Ada", "likes, commas"]]);
  });

  it("unescapes doubled quotes", () => {
    const parsed = parseCsv('quote\n"She said ""hi"""');
    expect(parsed.rows).toEqual([['She said "hi"']]);
  });

  it("keeps newlines inside quoted fields and tracks row lines", () => {
    const parsed = parseCsv('id,note\n1,"line one\nline two"\n2,plain');
    expect(parsed.rows).toEqual([
      ["1", "line one\nline two"],
      ["2", "plain"],
    ]);
    expect(parsed.errors).toEqual([]);
  });

  it("reports an unclosed quoted field with its starting line", () => {
    const parsed = parseCsv('id,note\n1,"never closed');
    expect(parsed.errors).toHaveLength(1);
    expect(parsed.errors[0].code).toBe("unclosed-quote");
    expect(parsed.errors[0].line).toBe(2);
  });

  it("reports rows with the wrong number of columns, with line numbers", () => {
    const parsed = parseCsv("a,b,c\n1,2,3\n4,5\n6,7,8,9");
    expect(parsed.errors.map((error) => error.line)).toEqual([3, 4]);
    expect(parsed.errors[0].message).toContain("2 columns");
    expect(parsed.rows[1]).toEqual(["4", "5"]);
  });

  it("skips blank lines and says so", () => {
    const parsed = parseCsv("a,b\n1,2\n\n3,4\n");
    expect(parsed.rows).toEqual([
      ["1", "2"],
      ["3", "4"],
    ]);
    expect(parsed.blankLines).toBe(1);
    expect(parsed.warnings.some((warning) => warning.code === "blank-lines")).toBe(true);
  });

  it("keeps a row made of a single quoted empty field", () => {
    const parsed = parseCsv('a,b\n1,2\n""\n3,4');
    expect(parsed.rows).toEqual([["1", "2"], [""], ["3", "4"]]);
    expect(parsed.blankLines).toBe(0);
    expect(parsed.warnings.some((warning) => warning.code === "blank-lines")).toBe(false);
  });

  it("keeps a single quoted empty field as the final unterminated record", () => {
    const parsed = parseCsv('a,b\n1,2\n""');
    expect(parsed.rows).toEqual([["1", "2"], [""]]);
    expect(parsed.blankLines).toBe(0);
  });

  it("strips a UTF-8 BOM and warns", () => {
    const parsed = parseCsv("\uFEFFa,b\n1,2");
    expect(parsed.hadBom).toBe(true);
    expect(parsed.header).toEqual(["a", "b"]);
    expect(parsed.warnings.some((warning) => warning.code === "bom")).toBe(true);
  });

  it("detects CRLF and mixed line endings", () => {
    const parsed = parseCsv("a,b\r\n1,2\r\n");
    expect(parsed.lineEnding).toBe("\r\n");
    expect(parsed.mixedLineEndings).toBe(false);

    const mixed = parseCsv("a,b\r\n1,2\n3,4");
    expect(mixed.mixedLineEndings).toBe(true);
    expect(mixed.warnings.some((warning) => warning.code === "mixed-line-endings")).toBe(true);
  });

  it("warns about duplicate and empty headers", () => {
    const parsed = parseCsv("name,name,\nAda,Lovelace,x");
    expect(parsed.warnings.some((warning) => warning.code === "duplicate-header")).toBe(true);
    expect(parsed.warnings.some((warning) => warning.code === "empty-header")).toBe(true);
  });

  it("generates column names when the first row is not a header", () => {
    const parsed = parseCsv("Ada,36\nGrace,85", { hasHeader: false });
    expect(parsed.header).toEqual(["column_1", "column_2"]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rowCount).toBe(2);
  });

  it("respects an explicit delimiter", () => {
    const parsed = parseCsv("a,b;c", { delimiter: ";" });
    expect(parsed.header).toEqual(["a,b", "c"]);
  });

  it("handles empty input", () => {
    const parsed = parseCsv("   \n");
    expect(parsed.empty).toBe(true);
    expect(parsed.header).toEqual([]);
    expect(parsed.rows).toEqual([]);
  });

  it("caps row-length errors for very broken files", () => {
    const rows = Array.from({ length: 40 }, (_, index) => `${index},x`).join("\n");
    const parsed = parseCsv(`a,b,c\n${rows}`);
    expect(parsed.errors.filter((error) => error.code === "row-length")).toHaveLength(25);
    expect(parsed.errors.some((error) => error.code === "error-limit")).toBe(true);
  });
});

describe("uniqueHeaders", () => {
  it("suffixes duplicates and fills empty names", () => {
    expect(uniqueHeaders(["a", "a", "", "b", "a"])).toEqual(["a", "a_2", "column_3", "b", "a_3"]);
  });

  it("skips a suffix that another column already uses", () => {
    expect(uniqueHeaders(["id", "id", "id_2"])).toEqual(["id", "id_3", "id_2"]);
    expect(uniqueHeaders(["a", "", "column_2"])).toEqual(["a", "column_2_2", "column_2"]);
    expect(csvToJson(["id", "id", "id_2"], [["1", "2", "3"]])).toEqual([{ id: "1", id_3: "2", id_2: "3" }]);
  });
});

describe("formatCsv", () => {
  it("quotes only the fields that need it", () => {
    const output = formatCsv(["a", "b"], [["plain", 'has "quotes"'], ["has,comma", "line\nbreak"]]);
    expect(output).toBe('a,b\nplain,"has ""quotes"""\n"has,comma","line\nbreak"');
  });

  it("uses the requested delimiter and line ending", () => {
    expect(formatCsv(["a", "b"], [["1", "2"]], { delimiter: "\t", lineEnding: "\r\n" })).toBe(
      "a\tb\r\n1\t2",
    );
  });

  it("pads short rows", () => {
    expect(formatCsv(["a", "b", "c"], [["1", "2"]])).toBe("a,b,c\n1,2,");
  });

  it("quotes an empty value in a one-column table so it survives a round trip", () => {
    const output = formatCsv(["email"], [["a@x.com"], [""], ["b@x.com"]]);
    expect(output).toBe('email\na@x.com\n""\nb@x.com');
    const reparsed = parseCsv(output);
    expect(reparsed.rows).toEqual([["a@x.com"], [""], ["b@x.com"]]);
    expect(reparsed.blankLines).toBe(0);
  });

  it("leaves empty cells bare when the table has more than one column", () => {
    expect(formatCsv(["a", "b"], [["", "x"], ["y", ""]])).toBe("a,b\n,x\ny,");
  });
});

describe("csvToJson", () => {
  it("builds objects keyed by the header", () => {
    expect(csvToJson(["name", "age"], [["Ada", "36"]])).toEqual([{ name: "Ada", age: "36" }]);
  });

  it("keeps duplicate columns as separate keys", () => {
    expect(csvToJson(["name", "name"], [["Ada", "Lovelace"]])).toEqual([
      { name: "Ada", name_2: "Lovelace" },
    ]);
  });

  it("pads missing cells with empty strings", () => {
    expect(csvToJson(["a", "b"], [["1"]])).toEqual([{ a: "1", b: "" }]);
  });

  it("keeps a column named __proto__ as an own property", () => {
    const [row] = csvToJson(["__proto__", "name"], [["polluted", "Ada"]]);
    expect(Object.hasOwn(row, "__proto__")).toBe(true);
    expect(JSON.stringify(row)).toBe('{"__proto__":"polluted","name":"Ada"}');
  });
});

describe("csvToTypeScript", () => {
  it("types every column as a string, matching the JSON output", () => {
    const output = csvToTypeScript(["name", "age", "active", "zip"], "Person");
    expect(output).toBe(
      "export interface Person {\n  name: string;\n  age: string;\n  active: string;\n  zip: string;\n}",
    );
  });

  it("does not narrow identifier-like values such as a leading-zero zip", () => {
    const output = csvToTypeScript(["zip", "phone", "id"]);
    expect(output).toContain("zip: string;");
    expect(output).toContain("phone: string;");
    expect(output).toContain("id: string;");
  });

  it("quotes property names that are not identifiers", () => {
    const output = csvToTypeScript(["first name"]);
    expect(output).toContain('"first name": string;');
  });

  it("handles no columns", () => {
    expect(csvToTypeScript([])).toBe("export interface Row {}");
  });

  describe("the type name", () => {
    // Words TypeScript will not take as the name of an interface: reserved words, the ones reserved in strict mode
    // (which a module always is), `await`, and the names of the built-in types.
    const reserved = [
      "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum",
      "export", "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "null",
      "return", "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with",
      "implements", "interface", "let", "package", "private", "protected", "public", "static", "yield", "await",
      "any", "unknown", "never", "number", "bigint", "boolean", "string", "symbol", "object", "undefined",
    ];
    // Words that look like they might be, and are fine.
    const allowed = [
      "Class", "Default", "String", "Number", "Object", "Array", "Date", "Row", "Person", "type", "of", "as", "async",
      "from", "get", "set", "constructor", "declare", "module", "namespace", "readonly", "keyof", "abstract", "is",
      "global", "require", "infer", "asserts", "arguments", "eval", "_", "$", "class_", "$class", "classy",
    ];

    /** The diagnostics the TypeScript compiler gives each source text, all checked in one program. */
    function diagnose(texts: string[]): string[][] {
      const files = new Map(texts.map((text, index) => [`/probe/f${index}.ts`, text]));
      const options: ts.CompilerOptions = { noEmit: true, strict: true, skipLibCheck: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext };
      const host = ts.createCompilerHost(options);
      const getSourceFile = host.getSourceFile.bind(host);
      host.getSourceFile = (name, languageVersion, ...rest) =>
        files.has(name) ? ts.createSourceFile(name, files.get(name) as string, languageVersion) : getSourceFile(name, languageVersion, ...rest);
      host.fileExists = (name) => files.has(name) || ts.sys.fileExists(name);
      host.readFile = (name) => files.get(name) ?? ts.sys.readFile(name);
      const program = ts.createProgram([...files.keys()], options, host);
      return [...files.keys()].map((name) => {
        const file = program.getSourceFile(name) as ts.SourceFile;
        return [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)].map((d) => ts.flattenDiagnosticMessageText(d.messageText, " "));
      });
    }

    it.each(reserved)("falls back to Row for the reserved name %s", (name) => {
      expect(csvToTypeScript(["a"], name)).toBe("export interface Row {\n  a: string;\n}");
    });

    it("keeps a name that only looks reserved, or differs in case", () => {
      for (const name of allowed) expect(csvToTypeScript(["a"], name), name).toBe(`export interface ${name} {\n  a: string;\n}`);
    });

    it("still falls back for a name that is not an identifier", () => {
      for (const name of ["", " ", "my type", "1st", "a-b", "a.b", "é", "class Row"]) {
        expect(csvToTypeScript(["a"], name), JSON.stringify(name)).toBe("export interface Row {\n  a: string;\n}");
      }
    });

    it("uses the default name for no name at all", () => {
      expect(csvToTypeScript(["a"])).toBe("export interface Row {\n  a: string;\n}");
    });

    it("writes TypeScript that compiles, for every name here, and the list is what the compiler rejects", () => {
      const names = [...reserved, ...allowed];
      const outputs = names.map((name) => csvToTypeScript(["a", "class", "first name"], name));
      const written = diagnose(outputs);
      expect(written.map((found, index) => (found.length ? `${names[index]}: ${found[0]}` : null)).filter(Boolean)).toEqual([]);

      // The same names used as they were typed: the compiler rejects exactly the reserved ones.
      const raw = diagnose(names.map((name) => `export interface ${name} {\n  a: string;\n}\n`));
      const rejected = names.filter((_, index) => raw[index].length > 0);
      expect(rejected.sort()).toEqual([...reserved].sort());
    });

    it("leaves property names alone, since a reserved word is fine as a property", () => {
      expect(csvToTypeScript(["class", "default", "string"], "Row")).toBe(
        "export interface Row {\n  class: string;\n  default: string;\n  string: string;\n}",
      );
    });
  });
});

describe("csvToYaml", () => {
  it("emits a sequence of quoted mappings", () => {
    expect(csvToYaml(["name", "age"], [["Ada", "36"]])).toBe('- name: "Ada"\n  age: "36"');
  });

  it("escapes quotes, backslashes and newlines", () => {
    expect(csvToYaml(["note"], [['a "b" \\ c\nd']])).toBe('- note: "a \\"b\\" \\\\ c\\nd"');
  });

  // A raw control character makes the document invalid YAML, and js-yaml refuses to load it. Escaped the way the
  // JSON formatter's YAML conversion does (#234).
  describe("control characters", () => {
    const yamlOf = (value: string) => csvToYaml(["note"], [[value]]);

    it.each([
      ["NUL", "\u0000", "\\x00"],
      ["BEL", "\u0007", "\\x07"],
      ["backspace", "\u0008", "\\x08"],
      ["vertical tab", "\u000b", "\\x0B"],
      ["form feed", "\u000c", "\\x0C"],
      ["shift out", "\u000e", "\\x0E"],
      ["ESC", "\u001b", "\\x1B"],
      ["unit separator", "\u001f", "\\x1F"],
      ["DEL", "\u007f", "\\x7F"],
      ["next line", "\u0085", "\\x85"],
      ["C1 control", "\u009f", "\\x9F"],
      ["line separator", "\u2028", "\\u2028"],
      ["paragraph separator", "\u2029", "\\u2029"],
      ["noncharacter FFFE", "\ufffe", "\\uFFFE"],
      ["noncharacter FFFF", "\uffff", "\\uFFFF"],
    ])("writes %s as an escape", (_name, character, escape) => {
      expect(yamlOf(`a${character}b`)).toBe(`- note: "a${escape}b"`);
    });

    it("writes a tab as \\t", () => {
      expect(yamlOf("a\tb")).toBe('- note: "a\\tb"');
    });

    it("keeps the escapes it already had", () => {
      expect(yamlOf('q"\\\n\r')).toBe('- note: "q\\"\\\\\\n\\r"');
    });

    it("leaves no raw control character anywhere in the output", () => {
      const every = Array.from({ length: 0xa0 }, (_, code) => String.fromCharCode(code)).join("");
      const output = csvToYaml([`k${every}`], [[every, `x${every}y`]]);
      // Only the line breaks between the lines of the document are left.
      expect(output.replace(/\n/g, "")).not.toMatch(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/);
    });

    it("escapes them in a column name too", () => {
      expect(csvToYaml(["a\u0007b"], [["x"]])).toBe('- "a\\x07b": "x"');
    });

    it("leaves other text, accents and emoji as they were", () => {
      expect(yamlOf("café \u00e9 \u{1f600} \u00a0")).toBe('- note: "café \u00e9 \u{1f600} \u00a0"');
    });
  });

  it("quotes non-identifier keys", () => {
    expect(csvToYaml(["first name"], [["Ada"]])).toBe('- "first name": "Ada"');
  });

  it("quotes keys that YAML would read as null or a boolean", () => {
    const output = csvToYaml(
      ["null", "Null", "true", "FALSE", "yes", "no", "on", "Off", "y", "N"],
      [["x", "x", "x", "x", "x", "x", "x", "x", "x", "x"]],
    );
    for (const key of ["null", "Null", "true", "FALSE", "yes", "no", "on", "Off", "y", "N"]) {
      expect(output).toContain(`"${key}": "x"`);
    }
    // The first key also carries the sequence dash.
    expect(output.startsWith('- "null": "x"')).toBe(true);
  });

  it("leaves ordinary keys unquoted", () => {
    expect(csvToYaml(["first_name", "user-id"], [["Ada", "1"]])).toBe(
      '- first_name: "Ada"\n  user-id: "1"',
    );
  });

  it("returns an empty sequence for no rows", () => {
    expect(csvToYaml(["a"], [])).toBe("[]");
  });
});

describe("csvToSql", () => {
  it("quotes text and leaves numbers bare", () => {
    expect(csvToSql(["name", "age"], [["Ada", "36"]], "people")).toBe(
      "INSERT INTO `people` (`name`, `age`) VALUES ('Ada', 36);",
    );
  });

  it("uses NULL for empty cells", () => {
    expect(csvToSql(["note"], [[""]], "t")).toBe("INSERT INTO `t` (`note`) VALUES (NULL);");
  });

  it("quotes identifier-like values so leading zeros and plus signs survive", () => {
    expect(csvToSql(["zip", "phone", "id"], [["02134", "+15551234567", "007"]], "t")).toBe(
      "INSERT INTO `t` (`zip`, `phone`, `id`) VALUES ('02134', '+15551234567', '007');",
    );
  });

  it("still emits plain numbers bare", () => {
    expect(csvToSql(["a", "b", "c", "d"], [["0", "-2.5", "1e3", "36"]], "t")).toContain(
      "VALUES (0, -2.5, 1e3, 36);",
    );
  });

  it("escapes single quotes and backslashes", () => {
    expect(csvToSql(["note"], [["O'Brien \\ ok"]], "t")).toBe(
      "INSERT INTO `t` (`note`) VALUES ('O''Brien \\\\ ok');",
    );
  });

  it("escapes backticks in identifiers", () => {
    expect(csvToSql(["we`ird"], [["x"]], "ta`ble")).toBe(
      "INSERT INTO `ta``ble` (`we``ird`) VALUES ('x');",
    );
  });
});

describe("prettifyCsv", () => {
  it("aligns columns and adds a separator", () => {
    const output = prettifyCsv(["name", "n"], [["Ada", "1"], ["Grace Hopper", "22"]]);
    expect(output.split("\n")[0]).toBe("name         | n");
    expect(output.split("\n")[1]).toBe("-------------+---");
    expect(output.split("\n")[2]).toBe("Ada          | 1");
  });

  it("returns an empty string without columns", () => {
    expect(prettifyCsv([], [])).toBe("");
  });
});

describe("delimiterLabel", () => {
  it("names each delimiter", () => {
    expect(delimiterLabel(",")).toBe("Comma");
    expect(delimiterLabel("\t")).toBe("Tab");
  });
});
