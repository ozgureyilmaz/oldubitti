import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generatePrivateKey, privateKeyToAccount} from 'viem/accounts';
import {usdc} from './fuji.js';
import {challenge, encodeHeader, validatePayment} from './x402.js';

test('exact Fuji payment binds the owner, vault, amount, asset and short signature window', async () => {
  const account = privateKeyToAccount(generatePrivateKey());
  const accepted = challenge.accepts[0];
  const now = Math.floor(Date.now()/1000);
  const authorization = {
    from:account.address,to:accepted.payTo,value:accepted.amount,
    validAfter:String(now-45),validBefore:String(now+300),nonce:'0x'+'12'.repeat(32)
  };
  const signature = await account.signTypedData({
    domain:{chainId:43113,verifyingContract:usdc,name:'USD Coin',version:'2'},
    types:{TransferWithAuthorization:[
      {name:'from',type:'address'},{name:'to',type:'address'},{name:'value',type:'uint256'},
      {name:'validAfter',type:'uint256'},{name:'validBefore',type:'uint256'},{name:'nonce',type:'bytes32'}
    ]},
    primaryType:'TransferWithAuthorization',
    message:{...authorization,value:BigInt(authorization.value),validAfter:BigInt(authorization.validAfter),validBefore:BigInt(authorization.validBefore)}
  });
  const payload = {x402Version:2,resource:challenge.resource,accepted,payload:{authorization,signature}};
  const verify = input => validatePayment(encodeHeader(input),account.address,now);
  assert.deepEqual(await verify(payload),payload);
  for (const change of [
    {scheme:'upto'}, {network:'eip155:43114'}, {asset:account.address}, {payTo:account.address}, {amount:'1'},
  ]) {
    await assert.rejects(verify({...payload,accepted:{...accepted,...change}}),{status:400});
  }
  for (const change of [
    {to:account.address}, {value:'20000001'}, {validBefore:String(now+3600)}, {nonce:'0x'+'34'.repeat(32)}
  ]) {
    await assert.rejects(verify({...payload,payload:{signature,authorization:{...authorization,...change}}}),{status:400});
  }
  await assert.rejects(validatePayment(encodeHeader(payload),accepted.payTo,now),{status:400});
});
