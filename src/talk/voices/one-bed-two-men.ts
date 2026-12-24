import said from '../../../story/voices/one-bed-two-men/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/one-bed-two-men/*.m4a', { eager: true, import: 'default', query: '?url' }) };
