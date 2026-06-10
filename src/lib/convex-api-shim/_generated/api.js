const functionNameSymbol = Symbol.for("functionName");

function makeApi(path = []) {
  return new Proxy(
    {},
    {
      get(_target, property) {
        if (property === functionNameSymbol) {
          const [moduleName, functionName] = path;
          return moduleName && functionName ? `${moduleName}:${functionName}` : undefined;
        }

        if (typeof property !== "string") {
          return undefined;
        }

        return makeApi([...path, property]);
      },
    },
  );
}

export const api = makeApi();
export const internal = makeApi();
export const components = {};
