import said from '../../../story/voices/kwok/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/kwok/*.m4a', { eager: true, import: 'default', query: '?url' }) };
