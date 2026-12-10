import { entries } from 'tar';
import { createGunzip } from 'zlib';

export interface PackageFiles {
  [file: string]: Buffer;
}

/** Lit une archive .tgz (flux Node) et renvoie le contenu de chaque entrée, indexé par son chemin. */
export async function untar(stream: NodeJS.ReadableStream): Promise<PackageFiles> {
  const gunzip = createGunzip();
  stream.on('error', (error) => gunzip.destroy(error));
  stream.pipe(gunzip);

  const files: PackageFiles = {};
  for await (const entry of entries(gunzip as AsyncIterable<Uint8Array>)) {
    files[entry.path] = Buffer.from(await entry.bytes());
  }
  return files;
}
