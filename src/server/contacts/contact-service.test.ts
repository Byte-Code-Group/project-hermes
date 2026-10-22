import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryContactRepository } from "@/test/fakes/in-memory-contact-repository";
import { ConflictError, ValidationError } from "../shared/errors";
import { createContactService } from "./contact-service";
import { signUnsubscribeToken } from "./unsubscribe-token";

const secret = "s3cret";

describe("contact service", () => {
  let contacts: InMemoryContactRepository;
  let service: ReturnType<typeof createContactService>;
  const now = new Date("2026-01-01T12:00:00Z");

  beforeEach(() => {
    contacts = new InMemoryContactRepository();
    service = createContactService({ contacts, unsubscribeSecret: secret, now: () => now });
  });

  describe("addContact", () => {
    it("stores a normalized, subscribed contact", async () => {
      const contact = await service.addContact("ws1", {
        email: " Ana@Example.com ",
        firstName: " Ana ",
        lastName: "",
      });

      expect(contact).toMatchObject({
        workspaceId: "ws1",
        email: "ana@example.com",
        firstName: "Ana",
        lastName: null,
        status: "subscribed",
      });
      expect(contacts.items).toHaveLength(1);
    });

    it("rejects an invalid email", async () => {
      await expect(service.addContact("ws1", { email: "nope" })).rejects.toThrow(ValidationError);
    });

    it("rejects a duplicate email in the same workspace regardless of case", async () => {
      await service.addContact("ws1", { email: "ana@example.com" });
      await expect(service.addContact("ws1", { email: "ANA@example.com" })).rejects.toThrow(
        ConflictError,
      );
    });

    it("allows the same email in different workspaces", async () => {
      await service.addContact("ws1", { email: "ana@example.com" });
      await expect(service.addContact("ws2", { email: "ana@example.com" })).resolves.toMatchObject({
        workspaceId: "ws2",
      });
    });
  });

  it("lists only the workspace's contacts", async () => {
    await service.addContact("ws1", { email: "a@x.com" });
    await service.addContact("ws2", { email: "b@x.com" });
    expect((await service.listContacts("ws1")).map((c) => c.email)).toEqual(["a@x.com"]);
  });

  describe("unsubscribe", () => {
    it("unsubscribes the contact referenced by a valid token", async () => {
      const contact = await service.addContact("ws1", { email: "ana@example.com" });

      const result = await service.unsubscribe(signUnsubscribeToken(contact.id, secret));

      expect(result).toEqual({ ok: true, email: "ana@example.com" });
      expect(contacts.items[0]).toMatchObject({ status: "unsubscribed", unsubscribedAt: now });
    });

    it("is idempotent", async () => {
      const contact = await service.addContact("ws1", { email: "ana@example.com" });
      const token = signUnsubscribeToken(contact.id, secret);

      await service.unsubscribe(token);
      const result = await service.unsubscribe(token);

      expect(result).toEqual({ ok: true, email: "ana@example.com" });
    });

    it("fails for a forged token", async () => {
      await service.addContact("ws1", { email: "ana@example.com" });
      expect(await service.unsubscribe("forged.token")).toEqual({ ok: false });
    });

    it("fails for an unknown contact", async () => {
      expect(await service.unsubscribe(signUnsubscribeToken("ghost", secret))).toEqual({
        ok: false,
      });
    });
  });
});
