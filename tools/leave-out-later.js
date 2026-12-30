/**
 * Takes what a build doesn't offer out of the app itself, not just off the screen: Apple doesn't allow dormant features.
 * Each use of LATER and EMAIL_SIGN_IN from src/config.ts becomes true or false, the side that can't run is dropped, and so are imports only it used.
 * The code stays in this repository. See LATER in src/config.ts.
 */
module.exports = ({ types: t }, has) => {
  const known = (node) => (t.isBooleanLiteral(node) ? node.value : null);
  const settle = {
    UnaryExpression: { exit(path) { const v = known(path.node.argument); if (path.node.operator === '!' && v !== null) path.replaceWith(t.booleanLiteral(!v)); } },
    LogicalExpression: { exit(path) {
      const v = known(path.node.left);
      if (v !== null && path.node.operator !== '??') path.replaceWith((path.node.operator === '&&') === v ? path.node.right : path.node.left);
    } },
    ConditionalExpression: { exit(path) { const v = known(path.node.test); if (v !== null) path.replaceWith(v ? path.node.consequent : path.node.alternate); } },
    IfStatement: { exit(path) {
      const v = known(path.node.test);
      if (v === null) return;
      const kept = v ? path.node.consequent : path.node.alternate;
      if (!kept) path.remove(); else path.replaceWith(kept);
    } },
  };
  return {
    name: 'leave-out-later',
    visitor: {
      Program(program) {
        const switches = Object.keys(has).map((name) => [name, program.scope.getBinding(name)]).filter(([, found]) => {
          const from = found?.path.parentPath?.node;
          return t.isImportDeclaration(from) && /(^|\/)config$/.test(from.source.value);
        });
        if (switches.length === 0) return;
        const used = Object.values(program.scope.bindings).filter((b) => b.kind === 'module' && b.referenced).map((b) => b.identifier.name);
        for (const [name, found] of switches) for (const at of found.referencePaths) at.replaceWith(t.booleanLiteral(has[name]));
        program.traverse(settle);
        program.scope.crawl();
        for (const name of used) {
          const binding = program.scope.getBinding(name);
          if (!binding || binding.referenced) continue;
          const line = binding.path.parentPath;
          binding.path.remove();
          if (line.node && line.node.specifiers.length === 0) line.remove();
        }
      },
    },
  };
};
