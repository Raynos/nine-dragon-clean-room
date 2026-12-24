import said from '../../../story/voices/the-eleventh-guard/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-eleventh-guard/*.m4a', { eager: true, import: 'default', query: '?url' }) };
