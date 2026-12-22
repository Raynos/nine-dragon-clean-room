// Ask before every new row. Brings in the owner's newest word, then says yes (exit 0) or no (exit 1).
//
//   node tools/may-start.mjs B6
import { ownerWord, sayOwner } from './ship/owner.mjs';
import { Refused, takeIn, withLock } from './ship/repo.mjs';

try {
  const word = ownerWord(await withLock('ship', takeIn));
  sayOwner(word, console.log);
  if (word === 'go') console.log(`Go. ${process.argv[2] ?? 'The next row'} may start.`);
  else process.exitCode = 1;
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.error(`${error.message}\nThe owner's word could not be read, so start nothing new.`);
  process.exitCode = 1;
}
