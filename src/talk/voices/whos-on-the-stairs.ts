import said from '../../../story/voices/whos-on-the-stairs/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/whos-on-the-stairs/*.m4a', { eager: true, import: 'default', query: '?url' }) };
