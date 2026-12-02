"use strict";

const assert = require("assert");
const { evaluateAdminVoiceIdentity } = require("../../Data/marion/runtime/MarionAdminVoiceIdentityGate.js");

let gate = evaluateAdminVoiceIdentity({ speakerHint: "Mac" });
assert.strictEqual(gate.authorized, false);
assert.strictEqual(gate.adminVoiceAllowed, false);
assert.strictEqual(gate.audioStored, false);

 gate = evaluateAdminVoiceIdentity({ speakerHint: "Guest" });
assert.strictEqual(gate.authorized, false);
assert.strictEqual(gate.reason, "ADMIN_SPEAKER_NOT_ACCEPTED");

gate = evaluateAdminVoiceIdentity(
  { speakerHint: "Mac", adminToken: "abc123" },
  { requireAdminToken: true, requiredAdminToken: "abc123" }
);
assert.strictEqual(gate.authorized, true);
assert.strictEqual(gate.tokenAccepted, true);

gate = evaluateAdminVoiceIdentity(
  { speakerHint: "Mac", adminToken: "wrong" },
  { requireAdminToken: true, requiredAdminToken: "abc123" }
);
assert.strictEqual(gate.authorized, false);
assert.strictEqual(gate.reason, "ADMIN_SERVER_PROOF_OR_TOKEN_REQUIRED");

const principal={verified:true,sessionVerified:true,verifiedBy:'server_middleware',role:'owner',sessionId:'phase3-admin'};
assert.equal(evaluateAdminVoiceIdentity({speakerHint:'Mac',adminVerified:true,authorization:{trustedServerAuth:true}}, {requiredAdminToken:'fixture-secret'}).authorized,false);
assert.equal(evaluateAdminVoiceIdentity({speakerHint:'Mac'},{trustedServerAuth:true,requiredAdminToken:'fixture-secret'}).authorized,false);
assert.equal(evaluateAdminVoiceIdentity({speakerHint:'Mac',sessionId:'phase3-admin'},{trustedServerAuth:true,serverVerifiedAuth:principal}).authorized,true);
assert.equal(evaluateAdminVoiceIdentity({speakerHint:'Mac',sessionId:'other'},{trustedServerAuth:true,serverVerifiedAuth:principal,requiredAdminToken:'fixture-secret'}).authorized,false);
console.log("PASS marion-admin-voice-identity-gate");
