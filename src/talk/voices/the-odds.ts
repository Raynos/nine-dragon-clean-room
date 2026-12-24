import said from '../../../story/voices/the-odds/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-odds/*.m4a', { eager: true, import: 'default', query: '?url' }) };
