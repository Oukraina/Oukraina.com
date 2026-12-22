/// <reference path="../pb_data/types.d.ts" />

// PocketBase v0.23+ JSVM hooks for the .Oukraina gossips collection

onRecordCreateRequest((e) => {
    const record = e.record;
    const source = record.getString("source");

    if (source === "agent") {
        const expectedKey = $os.getenv("OUKRAINA_AGENT_KEY");
        const providedKey = e.requestInfo().headers["x_agent_key"] || "";

        if (!expectedKey || providedKey !== expectedKey) {
            throw new ForbiddenError("Valid X-Agent-Key header is required for agent gossips.");
        }
    }

    if (record.get("x") === null || record.get("x") === undefined) {
        record.set("x", 0);
    }
    if (record.get("y") === null || record.get("y") === undefined) {
        record.set("y", 0);
    }

    const rawLinks = record.getStringSlice("links") || [];
    const seen = {};
    const cleanLinks = [];
    for (let i = 0; i < rawLinks.length; i++) {
        const id = rawLinks[i];
        if (id && id !== record.id && !seen[id]) {
            seen[id] = true;
            cleanLinks.push(id);
        }
    }
    record.set("links", cleanLinks);

    return e.next();
}, "gossips");

onRecordUpdateRequest((e) => {
    const record = e.record;
    const orig = record.original();

    if (orig) {
        record.set("text", orig.getString("text"));
        record.set("source", orig.getString("source"));
        record.set("hue", orig.getFloat("hue"));
    }

    const rawLinks = record.getStringSlice("links") || [];
    const seen = {};
    const cleanLinks = [];
    for (let i = 0; i < rawLinks.length; i++) {
        const id = rawLinks[i];
        if (id && id !== record.id && !seen[id]) {
            seen[id] = true;
            cleanLinks.push(id);
        }
    }
    record.set("links", cleanLinks);

    return e.next();
}, "gossips");
