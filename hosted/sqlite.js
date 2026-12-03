/** A synchronous subset shared by the Node and Durable Object stores. */
export function durableSql(sql) {
  return {
    exec: statement => sql.exec(statement),
    prepare(statement) {
      return {
        get: (...args) => sql.exec(statement, ...args).toArray()[0],
        all: (...args) => sql.exec(statement, ...args).toArray(),
        run: (...args) => {
          sql.exec(statement, ...args).toArray();
          return {changes:sql.exec('SELECT changes() AS n').one().n};
        },
      };
    },
  };
}
