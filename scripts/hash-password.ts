export {};

// Prints an argon2id hash for HOME_ADMIN_PASSWORD_HASH. The password is read
// from stdin so it stays out of shell history.
process.stdout.write("admin password: ");
let password = "";
for await (const line of console) {
  password = line;
  break;
}
if (password.length < 8) {
  console.error("use at least 8 characters");
  process.exit(1);
}
console.log(await Bun.password.hash(password, { algorithm: "argon2id" }));
