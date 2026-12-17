ALTER TABLE saved_investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_graphs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_experiments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own investigations"
  ON saved_investigations FOR ALL
  USING (auth.uid() = owner_id);

CREATE POLICY "Users manage own graphs"
  ON private_graphs FOR ALL
  USING (auth.uid() = owner_id);

CREATE POLICY "Users manage own experiments"
  ON ml_experiments FOR ALL
  USING (auth.uid() = owner_id);