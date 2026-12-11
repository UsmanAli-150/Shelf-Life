// Every interface method throws this until a real repository overrides it.
module.exports = function notImplemented(interfaceName, method) {
  return new Error(`${interfaceName}.${method}() is not implemented`);
};
