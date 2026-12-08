#!/usr/bin/env node

// Point d'entrée exécutable, et rien d'autre : la définition des commandes vit dans build-cli.ts,
// qu'on peut importer (tests) sans parser process.argv.
import yargs from 'yargs';
import { buildCli } from './build-cli';

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
buildCli(yargs(process.argv.slice(2))).argv;
