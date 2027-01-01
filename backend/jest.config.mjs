export default {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/helpers/environment.ts"],
  roots: ["<rootDir>/tests"],
};
