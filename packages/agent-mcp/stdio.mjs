#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createOldubittiServer } from './server.mjs';
const server = createOldubittiServer({token:process.env.OLDUBITTI_INVITE});
await server.connect(new StdioServerTransport());
