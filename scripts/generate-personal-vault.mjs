import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const output = new URL('../apps/buyer/app/spending/vault-build.json', import.meta.url);
execFileSync('forge', ['build', '--root', 'contracts', '--ast', '--quiet'], { cwd:repo, stdio:'inherit' });
const read = path => JSON.parse(readFileSync(new URL('../contracts/out/'+path,import.meta.url),'utf8'));
const vault = read('OldubittiVault.sol/OldubittiVault.json');
const eip712 = read('EIP712.sol/EIP712.json');

const immutables = {};
for (const artifact of [vault,eip712]) {
  for (const contract of artifact.ast.nodes) {
    for (const element of contract.nodes ?? []) {
      if (element.nodeType !== 'VariableDeclaration' || element.mutability !== 'immutable') continue;
      const refs = vault.deployedBytecode.immutableReferences[element.id];
      if (refs?.length) immutables[element.name] = refs;
    }
  }
}
const expected = ['token','owner','platform','_cachedDomainSeparator','_cachedChainId','_cachedThis','_hashedName','_hashedVersion','_name','_version'];
if (Object.keys(immutables).length !== expected.length ||
    expected.some(name => !immutables[name]?.every(({length})=>length===32))) {
  throw Error('The vault immutable layout changed. Review runtime verification before generating this artifact.');
}
const artifact = JSON.stringify({
  abi:vault.abi, bytecode:vault.bytecode.object, runtime:vault.deployedBytecode.object, immutables
},null,2)+'\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output,'utf8') !== artifact) throw Error('Regenerate the personal vault artifact.');
} else {
  writeFileSync(output,artifact);
}
